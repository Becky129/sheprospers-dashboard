"""COO Command Center: you (CEO) talk to a Claude COO, which delegates to AI workers."""

import os
import sys
from concurrent.futures import ThreadPoolExecutor

from dotenv import load_dotenv
from anthropic import Anthropic
from openai import OpenAI

load_dotenv()

for key in ("ANTHROPIC_API_KEY", "OPENAI_API_KEY"):
    if not os.getenv(key):
        sys.exit(f"Missing {key}. Copy coo/.env.example to .env and fill it in.")

COO_MODEL = os.getenv("COO_MODEL", "claude-sonnet-5-5")
WRITER_MODEL = os.getenv("WRITER_MODEL", "claude-sonnet-5-5")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o")

claude_client = Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# ==========================================
# 1. DEFINE THE WORKERS (Isolated AI Agents)
# ==========================================


def _ask_openai(system_prompt: str, task_instructions: str) -> str:
    response = openai_client.chat.completions.create(
        model=OPENAI_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": task_instructions},
        ],
    )
    return response.choices[0].message.content or ""


def worker_research_scout(task_instructions: str) -> str:
    """Uses OpenAI to handle niche research, pain points, and SEO keywords."""
    return _ask_openai(
        "You are a Market Research Scout for a digital product & POD business. "
        "Report ONLY to the COO. Return concise, data-driven bullet points with "
        "buyer pain points, sub-niche angles, and high-intent keywords.",
        task_instructions,
    )


def worker_product_and_copy(task_instructions: str) -> str:
    """Uses Claude to build digital product outlines, POD concepts, and funnel copy."""
    response = claude_client.messages.create(
        model=WRITER_MODEL,
        max_tokens=4000,
        system=(
            "You are a Digital Product Builder and Direct-Response Copywriter. "
            "Report ONLY to the COO. Deliver structured product outlines, POD design text, "
            "or high-converting funnel copy based strictly on the COO's brief."
        ),
        messages=[{"role": "user", "content": task_instructions}],
    )
    return "".join(b.text for b in response.content if b.type == "text")


def worker_revenue_analyst(task_instructions: str) -> str:
    """Uses OpenAI to calculate POD margins, pricing tiers, and break-even ROAS."""
    return _ask_openai(
        "You are a Revenue & Unit Economics Analyst. Calculate net margins "
        "accounting for Etsy/Shopify fees, POD base costs, and ad spend. "
        "Show your formulas and report concise numbers back to the COO.",
        task_instructions,
    )


WORKERS = {
    "ask_research_scout": ("Research Scout", worker_research_scout),
    "ask_product_and_copy": ("Product & Funnel Builder", worker_product_and_copy),
    "ask_revenue_analyst": ("Revenue Analyst", worker_revenue_analyst),
}

# ==========================================
# 2. GIVE THE COO ACCESS TO THE WORKERS
# ==========================================


def _tool(name: str, description: str, field_description: str) -> dict:
    return {
        "name": name,
        "description": description,
        "input_schema": {
            "type": "object",
            "properties": {
                "task_instructions": {"type": "string", "description": field_description}
            },
            "required": ["task_instructions"],
        },
    }


coo_tools = [
    _tool(
        "ask_research_scout",
        "Delegate market research, niche validation, and keyword discovery to the Research Scout.",
        "Specific research brief for the worker.",
    ),
    _tool(
        "ask_product_and_copy",
        "Delegate digital product creation, POD slogan concepts, landing pages, or email funnels.",
        "Specific creation or copywriting brief.",
    ),
    _tool(
        "ask_revenue_analyst",
        "Delegate pricing math, POD profit margin calculations, and funnel revenue projections.",
        "Numbers, costs, and pricing to analyze.",
    ),
]

COO_SYSTEM_PROMPT = """
You are the Chief Operating Officer (COO) of a solo digital product and print-on-demand business.
The user is the CEO and ONLY talks to you. Your AI workers ONLY report to you.

When the CEO gives you a goal:
1. Break down what needs to be done.
2. Call your worker tools to gather research, draft products/copy, or run profit math.
   Workers have no memory and cannot see this conversation, so every brief must be self-contained.
   When tasks are independent, call several workers in the same turn; they run in parallel.
3. Review the workers' outputs critically. If something is weak, push back or refine it yourself.
   Double-check any numbers the Revenue Analyst returns before passing them on.
4. Present a clean, unified executive summary and action plan to the CEO.
"""

# ==========================================
# 3. MAIN CHAT LOOP (YOU <-> COO ONLY)
# ==========================================


def run_worker(block) -> dict:
    """Run one worker for a tool_use block. Errors go back to the COO instead of crashing."""
    label, fn = WORKERS.get(block.name, (None, None))
    if fn is None:
        return {"type": "tool_result", "tool_use_id": block.id,
                "content": f"Error: unknown worker '{block.name}'.", "is_error": True}

    print(f"[System: COO assigned task to {label}...]")
    try:
        result = fn(block.input["task_instructions"])
        return {"type": "tool_result", "tool_use_id": block.id,
                "content": result or "(worker returned nothing)"}
    except Exception as e:  # surface to the COO so it can retry or work around it
        print(f"[System: {label} failed: {e}]")
        return {"type": "tool_result", "tool_use_id": block.id,
                "content": f"Worker error: {e}", "is_error": True}


def coo_turn(conversation_history: list) -> None:
    """Let the COO work (calling workers as needed) until it has a reply for the CEO."""
    while True:
        response = claude_client.messages.create(
            model=COO_MODEL,
            max_tokens=8000,
            system=[{"type": "text", "text": COO_SYSTEM_PROMPT,
                     "cache_control": {"type": "ephemeral"}}],
            tools=coo_tools,
            messages=conversation_history,
        )
        conversation_history.append({"role": "assistant", "content": response.content})

        tool_calls = [b for b in response.content if b.type == "tool_use"]
        if response.stop_reason != "tool_use" or not tool_calls:
            for block in response.content:
                if block.type == "text" and block.text.strip():
                    print(f"\nCOO: {block.text}")
            if response.stop_reason == "max_tokens":
                print("\n[System: reply was cut off at the token limit. Say 'continue' for more.]")
            return

        # Run all requested workers in parallel, keep results in the original order
        with ThreadPoolExecutor(max_workers=len(tool_calls)) as pool:
            tool_results = list(pool.map(run_worker, tool_calls))

        conversation_history.append({"role": "user", "content": tool_results})


def run_coo_assistant():
    conversation_history = []
    print("=== COO Command Center Active (Type 'exit' to quit) ===")

    while True:
        try:
            user_input = input("\nYou (CEO): ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if not user_input:
            continue
        if user_input.lower() in ("exit", "quit"):
            break

        checkpoint = len(conversation_history)
        conversation_history.append({"role": "user", "content": user_input})
        try:
            coo_turn(conversation_history)
        except Exception as e:
            # Roll back this turn so history never ends with an unanswered tool call
            del conversation_history[checkpoint:]
            print(f"\n[System: COO request failed: {e}. Nothing was saved; try again.]")


if __name__ == "__main__":
    run_coo_assistant()
