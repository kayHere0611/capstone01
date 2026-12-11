from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Dict, Optional
from datetime import datetime
import calendar
import re

app = FastAPI(
    title="SpendGlow Always-On AI Chatbot Microservice",
    description="Dedicated 24/7 conversational AI financial advisor microservice with session memory and live cashflow analysis.",
    version="2.0.0",
)

# Enable CORS so any frontend application can communicate with this microservice
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session store for multi-turn conversation history
CHAT_SESSIONS: Dict[str, List[Dict[str, str]]] = {}


# --- DATA MODELS ---
class TransactionItem(BaseModel):
    id: str
    title: str
    amount: float = Field(..., gt=0)
    category: str
    type: str = Field(..., pattern="^(expense|income)$")
    date: str


class ChatMessageRequest(BaseModel):
    session_id: str = Field(default="default-user")
    message: str = Field(..., min_length=1)
    monthly_budget: float = Field(default=40000.0, gt=0)
    transactions: List[TransactionItem] = []


class ChatMessageResponse(BaseModel):
    session_id: str
    reply: str
    suggested_prompts: List[str]
    quick_metrics: Dict[str, float]
    timestamp: str


def format_inr(value: float) -> str:
    return f"₹{round(value):,}"


def compute_financial_context(budget: float, transactions: List[TransactionItem]):
    expenses = [t for t in transactions if t.type == "expense"]
    incomes = [t for t in transactions if t.type == "income"]

    total_spent = sum(t.amount for t in expenses)
    extra_income = sum(t.amount for t in incomes)
    effective_budget = budget + extra_income
    remaining = effective_budget - total_spent
    percent_used = (
        min(100, round((total_spent / effective_budget) * 100))
        if effective_budget > 0
        else 0
    )

    now = datetime.now()
    last_day = calendar.monthrange(now.year, now.month)[1]
    days_left = max(1, last_day - now.day + 1)
    daily_safe = max(0, round(remaining / days_left))

    category_map = {
        "food": "Food & Dining",
        "transport": "Transport & Fuel",
        "shopping": "Shopping & Lifestyle",
        "bills": "Bills & Utilities",
        "entertainment": "Entertainment",
    }

    category_totals = []
    for cat_id, label in category_map.items():
        spent = sum(t.amount for t in expenses if t.category == cat_id)
        category_totals.append({"id": cat_id, "label": label, "spent": spent})

    category_totals.sort(key=lambda x: x["spent"], reverse=True)
    top_cat = category_totals[0] if category_totals and category_totals[0]["spent"] > 0 else None

    delivery_orders = [
        t
        for t in expenses
        if t.category == "food"
        and re.search(r"(zomato|swiggy|starbucks|cafe|coffee|restaurant)", t.title, re.I)
    ]

    return {
        "effective_budget": effective_budget,
        "total_spent": total_spent,
        "remaining": remaining,
        "percent_used": percent_used,
        "days_left": days_left,
        "daily_safe": daily_safe,
        "top_cat": top_cat,
        "delivery_count": len(delivery_orders),
        "delivery_spend": sum(t.amount for t in delivery_orders),
    }


def generate_conversational_reply(user_msg: str, ctx: dict) -> tuple[str, List[str]]:
    q = user_msg.lower().strip()

    # Intent 1: Top / Highest Spend
    if any(k in q for k in ["top", "highest", "most", "category", "where"]):
        if not ctx["top_cat"]:
            return (
                "You haven't logged any expenses yet! Add a transaction and I'll break down your top spending drivers immediately.",
                ["How do I budget ₹40,000?", "Daily safe limit?", "Savings tips"],
            )
        top = ctx["top_cat"]
        share = round((top["spent"] / ctx["total_spent"]) * 100) if ctx["total_spent"] > 0 else 0
        trim_20 = round(top["spent"] * 0.20)
        return (
            f"Your #1 spending category is **{top['label']}** at **{format_inr(top['spent'])}** "
            f"({share}% of your total outflow). Trimming it by just 20% recovers **{format_inr(trim_20)}** this month!",
            ["How can I save more?", "What is my daily safe limit?", "Check food delivery spend"],
        )

    # Intent 2: Daily Safe-to-Spend & Remaining Budget
    if any(k in q for k in ["safe", "daily", "limit", "left", "remaining", "budget"]):
        return (
            f"You have **{format_inr(max(0, ctx['remaining']))}** remaining for the next **{ctx['days_left']} days** "
            f"({ctx['percent_used']}% of your {format_inr(ctx['effective_budget'])} budget used). "
            f"Your **Daily Safe-to-Spend** allowance is **{format_inr(ctx['daily_safe'])}/day**.",
            ["What is my top spend?", "How can I save more?", "Can I afford ₹1,500 dinner?"],
        )

    # Intent 3: Affordability Check (e.g., "Can I afford 2000?")
    amount_match = re.search(r"(\d[\d,]*)", q)
    if any(k in q for k in ["afford", "buy", "spend", "purchase"]) and amount_match:
        proposed = float(amount_match.group(1).replace(",", ""))
        new_remaining = ctx["remaining"] - proposed
        new_daily = max(0, round(new_remaining / ctx["days_left"]))
        if new_remaining >= 0:
            return (
                f"Yes, you can afford **{format_inr(proposed)}**! After this purchase, you'll still have "
                f"**{format_inr(new_remaining)}** left, adjusting your Daily Safe-to-Spend to **{format_inr(new_daily)}/day**.",
                ["What is my top spend?", "How can I save more?", "Show budget summary"],
            )
        else:
            return (
                f"Careful! Spending **{format_inr(proposed)}** will push you **{format_inr(abs(new_remaining))}** over your monthly budget. "
                f"Consider deferring it until next month or trimming your top category.",
                ["What is my top spend?", "How can I save more?", "Daily safe limit?"],
            )

    # Intent 4: Savings & Habit Recommendations
    if any(k in q for k in ["save", "tip", "advice", "habit", "food", "delivery"]):
        if ctx["delivery_count"] >= 2:
            return (
                f"I spotted **{ctx['delivery_count']} cafe & food delivery orders** totaling **{format_inr(ctx['delivery_spend'])}**. "
                f"Swapping 2 delivery meals per week for home prep saves ~**₹1,800/month** effortlessly!",
                ["What is my top spend?", "Daily safe limit?", "Can I afford ₹1,000?"],
            )
        sweep = round(max(0, ctx["remaining"]) * 0.25)
        return (
            f"You're pacing well with {100 - ctx['percent_used']}% of your budget unspent! "
            f"Sweeping 25% of your remaining surplus (**{format_inr(sweep)}**) into savings right now locks in guaranteed monthly growth.",
            ["What is my top spend?", "Daily safe limit?", "Show budget summary"],
        )

    # Default Summary Reply
    return (
        f"Here's your live snapshot: Spent **{format_inr(ctx['total_spent'])}** of **{format_inr(ctx['effective_budget'])}** "
        f"({ctx['percent_used']}% used). Safe daily allowance: **{format_inr(ctx['daily_safe'])}/day**. "
        f"Ask me about your top expenses, savings tips, or check if you can afford a purchase!",
        ["What is my top spend?", "Daily safe limit?", "Can I afford ₹1,200?"],
    )


# --- ENDPOINTS ---
@app.get("/health")
def health_check():
    return {
        "service": "SpendGlow AI Chatbot Microservice",
        "status": "online",
        "uptime_mode": "24/7 Standalone Service",
        "timestamp": datetime.utcnow().isoformat(),
    }


@app.post("/api/v1/chat", response_model=ChatMessageResponse)
def chat_with_advisor(req: ChatMessageRequest):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    ctx = compute_financial_context(req.monthly_budget, req.transactions)
    reply_text, suggestions = generate_conversational_reply(req.message, ctx)

    # Store history in session store
    history = CHAT_SESSIONS.setdefault(req.session_id, [])
    history.append({"role": "user", "text": req.message})
    history.append({"role": "assistant", "text": reply_text})
    CHAT_SESSIONS[req.session_id] = history[-20:]  # Keep last 20 turns

    return ChatMessageResponse(
        session_id=req.session_id,
        reply=reply_text,
        suggested_prompts=suggestions,
        quick_metrics={
            "total_spent": float(ctx["total_spent"]),
            "remaining_budget": float(ctx["remaining"]),
            "daily_safe_to_spend": float(ctx["daily_safe"]),
            "percent_used": float(ctx["percent_used"]),
        },
        timestamp=datetime.utcnow().isoformat(),
    )


@app.get("/api/v1/chat/history/{session_id}")
def get_chat_history(session_id: str):
    return {
        "session_id": session_id,
        "messages": CHAT_SESSIONS.get(session_id, []),
    }