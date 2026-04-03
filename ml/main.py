"""
EIRIS ML + AI FastAPI Service
Endpoints:
  POST /predict          — ML prediction with feature importance
  POST /chat             — Gemini AI assistant
  POST /transcribe       — Audio → text via Gemini
  GET  /health           — Health check
"""

import os
import json
import numpy as np
import joblib
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List
import google.generativeai as genai
import tempfile

load_dotenv()

# ── App setup ─────────────────────────────────────────────────────────────────
app = FastAPI(title="EIRIS ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Load ML artifacts ─────────────────────────────────────────────────────────
MODEL_DIR = Path(__file__).parent / "model"

def load_artifacts():
    model_path = MODEL_DIR / "model.pkl"
    scaler_path = MODEL_DIR / "scaler.pkl"
    fi_path     = MODEL_DIR / "feature_importance.json"

    if not model_path.exists() or not scaler_path.exists():
        raise RuntimeError("Model not trained yet. Run: python train_model.py")

    clf    = joblib.load(model_path)
    scaler = joblib.load(scaler_path)
    fi     = json.loads(fi_path.read_text()) if fi_path.exists() else {}
    return clf, scaler, fi

try:
    clf, scaler, feature_importance = load_artifacts()
    print("✅ ML model loaded")
except Exception as e:
    clf = scaler = feature_importance = None
    print(f"⚠️  ML model not loaded: {e}")

# ── Gemini setup ──────────────────────────────────────────────────────────────
GEMINI_KEY = os.getenv("GEMINI_API_KEY", "")
gemini_model = None
if GEMINI_KEY:
    genai.configure(api_key=GEMINI_KEY)
    gemini_model = genai.GenerativeModel("gemini-1.5-flash")
    print("✅ Gemini configured")
else:
    print("⚠️  GEMINI_API_KEY not set — AI features disabled")

# ── Schemas ───────────────────────────────────────────────────────────────────

class PredictRequest(BaseModel):
    candidateName:      str = "Candidate"
    jobRole:            str = "Unknown Role"
    requiredSkills:     List[str] = []
    candidateSkills:    List[str] = []
    requiredExperience: float = 0
    candidateExperience: float = 0
    interviewScore:     Optional[float] = None
    requiresDegree:     bool = False
    hasDegree:          bool = False

class ChatMessage(BaseModel):
    role:    str   # "user" or "assistant"
    content: str

class ChatRequest(BaseModel):
    message:  str
    history:  List[ChatMessage] = []
    context:  Optional[dict] = None   # last analysis result for context

# ── Feature engineering ───────────────────────────────────────────────────────

def build_features(req: PredictRequest):
    req_skills  = [s.lower().strip() for s in req.requiredSkills if s.strip()]
    cand_skills = [s.lower().strip() for s in req.candidateSkills if s.strip()]

    skills_match_pct = 0.0
    if req_skills:
        matched = sum(1 for s in req_skills if s in cand_skills)
        skills_match_pct = (matched / len(req_skills)) * 100

    exp_ratio = 1.0
    if req.requiredExperience > 0:
        exp_ratio = min(2.0, req.candidateExperience / req.requiredExperience)

    interview_score = req.interviewScore if req.interviewScore is not None else 75.0

    return np.array([[
        skills_match_pct,
        exp_ratio,
        interview_score,
        float(req.hasDegree),
        float(req.requiresDegree),
    ]]), {
        "skills_match_pct": round(skills_match_pct, 1),
        "experience_ratio": round(exp_ratio, 3),
        "interview_score":  interview_score,
        "has_degree":       int(req.hasDegree),
        "degree_required":  int(req.requiresDegree),
    }

def build_explanation(req: PredictRequest, features: dict, decision: str, proba: float):
    """Generate human-readable reasons from feature values."""
    reasons = []
    suggestions = []

    req_skills  = [s.lower().strip() for s in req.requiredSkills if s.strip()]
    cand_skills = [s.lower().strip() for s in req.candidateSkills if s.strip()]
    missing     = [s for s in req_skills if s not in cand_skills]
    matched     = [s for s in req_skills if s in cand_skills]

    if missing:
        pct = round(len(missing) / len(req_skills) * 100) if req_skills else 0
        reasons.append({
            "id": "skills_missing", "category": "Skills", "severity": "high",
            "label": "Missing Required Skills",
            "explanation": f"Candidate is missing {len(missing)} of {len(req_skills)} required skill(s): {', '.join(missing)}. That's {pct}% of the required skill set.",
            "suggestion": "Upskill in the missing areas before reapplying.",
            "importance": round(feature_importance.get("skills_match_pct", 0.3), 3),
        })
        suggestions.append(f"Learn: {', '.join(missing[:3])}")

    if features["experience_ratio"] < 0.8 and req.requiredExperience > 0:
        gap = round(req.requiredExperience - req.candidateExperience, 1)
        reasons.append({
            "id": "experience_gap", "category": "Experience", "severity": "high",
            "label": "Insufficient Experience",
            "explanation": f"Role requires {req.requiredExperience} yr(s), candidate has {req.candidateExperience} yr(s) — gap of {gap} yr(s).",
            "suggestion": "Gain more hands-on experience or apply for junior roles.",
            "importance": round(feature_importance.get("experience_ratio", 0.25), 3),
        })
        suggestions.append(f"Gain {gap} more year(s) of experience.")

    score = req.interviewScore
    if score is not None and score < 60:
        reasons.append({
            "id": "score_low", "category": "Interview", "severity": "medium",
            "label": "Below Interview Score Threshold",
            "explanation": f"Interview score {score}/100 is below the passing threshold of 60.",
            "suggestion": "Practice mock interviews and technical problem-solving.",
            "importance": round(feature_importance.get("interview_score", 0.2), 3),
        })
        suggestions.append("Practice mock interviews to improve score.")

    if req.requiresDegree and not req.hasDegree:
        reasons.append({
            "id": "education_missing", "category": "Education", "severity": "medium",
            "label": "Degree Requirement Not Met",
            "explanation": "This role requires a formal degree which the candidate does not hold.",
            "suggestion": "Pursue relevant certifications or a degree program.",
            "importance": round(feature_importance.get("has_degree", 0.1), 3),
        })
        suggestions.append("Consider pursuing a relevant degree or certification.")

    # Borderline warning
    warnings = []
    if score is not None and 60 <= score < 80:
        warnings.append({
            "id": "score_borderline", "category": "Interview", "severity": "low",
            "label": "Borderline Interview Score",
            "explanation": f"Score of {score}/100 passes but is below the preferred 80. A second round is recommended.",
            "suggestion": "A follow-up technical round is recommended.",
        })

    return reasons, warnings, suggestions, matched

# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {
        "status": "ok",
        "model_loaded": clf is not None,
        "gemini_enabled": gemini_model is not None,
    }

@app.post("/predict")
def predict(req: PredictRequest):
    if clf is None or scaler is None:
        raise HTTPException(503, "ML model not loaded. Run train_model.py first.")

    X, features = build_features(req)
    X_scaled = scaler.transform(X)

    pred  = int(clf.predict(X_scaled)[0])          # 0=accepted, 1=rejected
    proba = float(clf.predict_proba(X_scaled)[0][pred])
    decision = "rejected" if pred == 1 else "accepted"

    # Match score = confidence of acceptance
    accept_proba = float(clf.predict_proba(X_scaled)[0][0])
    match_score  = round(accept_proba * 100)

    reasons, warnings, suggestions, matched_skills = build_explanation(req, features, decision, proba)

    req_skills  = [s.lower().strip() for s in req.requiredSkills if s.strip()]
    cand_skills = [s.lower().strip() for s in req.candidateSkills if s.strip()]
    missing_skills = [s for s in req_skills if s not in cand_skills]

    summary = (
        f"{req.candidateName} meets all requirements for {req.jobRole} and is recommended to proceed."
        if decision == "accepted" else
        f"{req.candidateName} did not meet {len(reasons)} requirement(s) for {req.jobRole}. Issues: {', '.join(set(r['category'] for r in reasons))}."
    )

    # Feature importance sorted
    fi_sorted = sorted(
        [{"feature": k, "importance": round(v * 100, 1), "value": features.get(k)} for k, v in feature_importance.items()],
        key=lambda x: -x["importance"]
    )

    return {
        "decision":      decision,
        "matchScore":    match_score,
        "confidence":    round(proba * 100, 1),
        "candidateName": req.candidateName,
        "jobRole":       req.jobRole,
        "summary":       summary,
        "reasons":       reasons,
        "warnings":      warnings,
        "suggestions":   suggestions,
        "featureImportance": fi_sorted,
        "breakdown": {
            "skills":     {"score": round(features["skills_match_pct"]), "matched": matched_skills, "missing": missing_skills, "required": req_skills, "candidate": cand_skills},
            "experience": {"score": round(min(100, features["experience_ratio"] * 100)), "candidate": req.candidateExperience, "required": req.requiredExperience},
            "interview":  {"score": round(features["interview_score"]), "raw": req.interviewScore, "threshold": 60},
            "education":  {"required": req.requiresDegree, "candidate": req.hasDegree, "passed": not req.requiresDegree or req.hasDegree},
        },
        "meta": {
            "model": "RandomForest",
            "features": features,
            "totalCriteria": 4,
            "failedCriteria": len(reasons),
            "evaluatedAt": __import__("datetime").datetime.utcnow().isoformat(),
        },
    }

@app.post("/chat")
async def chat(req: ChatRequest):
    if gemini_model is None:
        raise HTTPException(503, "Gemini API key not configured.")

    # Build system context
    system_ctx = """You are EIRIS AI, an expert hiring assistant for the Explainable Interview Rejection Inference System.
You help recruiters and candidates understand hiring decisions.
Be concise, empathetic, and actionable. Use bullet points for lists.
When asked about a candidate, refer to the analysis context provided."""

    context_str = ""
    if req.context:
        ctx = req.context
        context_str = f"""
Current candidate analysis:
- Candidate: {ctx.get('candidateName', 'Unknown')}
- Role: {ctx.get('jobRole', 'Unknown')}
- Decision: {ctx.get('decision', 'Unknown').upper()}
- Match Score: {ctx.get('matchScore', 'N/A')}%
- Summary: {ctx.get('summary', '')}
- Rejection reasons: {', '.join(r.get('label','') for r in ctx.get('reasons', []))}
- Suggestions: {', '.join(ctx.get('suggestions', []))}
"""

    # Build conversation history for Gemini
    history_text = ""
    for msg in req.history[-6:]:  # last 6 messages for context window
        role = "User" if msg.role == "user" else "Assistant"
        history_text += f"{role}: {msg.content}\n"

    full_prompt = f"{system_ctx}\n{context_str}\n{history_text}User: {req.message}\nAssistant:"

    try:
        response = gemini_model.generate_content(full_prompt)
        reply = response.text.strip()
    except Exception as e:
        raise HTTPException(500, f"Gemini error: {str(e)}")

    return {"reply": reply}

@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...)):
    if gemini_model is None:
        raise HTTPException(503, "Gemini API key not configured.")

    allowed = {".mp3", ".wav", ".m4a", ".ogg", ".flac"}
    ext = Path(file.filename).suffix.lower()
    if ext not in allowed:
        raise HTTPException(400, f"Unsupported file type: {ext}. Allowed: {', '.join(allowed)}")

    # Save to temp file
    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name

    try:
        # Upload to Gemini Files API
        audio_file = genai.upload_file(tmp_path, mime_type=f"audio/{ext.lstrip('.')}")

        prompt = """Transcribe this interview audio recording.
Then extract the following in JSON format:
{
  "transcript": "full transcript text",
  "candidateSkills": ["skill1", "skill2"],
  "experienceYears": 0,
  "hasDegree": false,
  "interviewScore": 70,
  "keyStrengths": ["strength1"],
  "keyWeaknesses": ["weakness1"],
  "sentiment": "positive|neutral|negative",
  "summary": "2-3 sentence summary"
}
Base interviewScore on confidence, clarity, and technical depth (0-100).
Return ONLY the JSON object, no markdown."""

        response = gemini_model.generate_content([audio_file, prompt])
        raw = response.text.strip()

        # Strip markdown code fences if present
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        raw = raw.strip()

        import json as _json
        extracted = _json.loads(raw)
    except Exception as e:
        raise HTTPException(500, f"Transcription failed: {str(e)}")
    finally:
        os.unlink(tmp_path)

    return extracted
