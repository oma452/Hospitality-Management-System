from openai import AzureOpenAI
from keyvault import get_secret
from datetime import datetime

AI_ENDPOINT = get_secret("AZURE-AI-ENDPOINT")
AI_KEY = get_secret("AZURE-AI-KEY")
AI_MODEL = get_secret("AZURE-AI-MODEL")
AI_API_VERSION = get_secret("AZURE-AI-API-VERSION")


client = AzureOpenAI(
    api_key=AI_KEY,
    azure_endpoint=AI_ENDPOINT,
    api_version=AI_API_VERSION
)

today_str = datetime.now().strftime("%b %d, %Y")

def generate_offer(guest: dict) -> dict:
    import json

    prompt = f"""
You are an AI model generating personalized offers for a hotel CRM.

Guest data:
{guest}

DISCOUNT RULES (MANDATORY):
- Calculate the discount based on the guest data (loyalty level, spending history, or preferences).
- The discount MUST be a percentage.
- The discount MUST be between 5% and 20%.
- The discount MUST NOT exceed 20% under any circumstances.
- If the guest data suggests a higher discount, cap it at 20%.

OUTPUT RULES:
- Respond with a JSON object ONLY.
- Do NOT include explanations, comments, or text outside the JSON.

JSON schema:
{{
    "offer_title": "",
    "description": "",         // must start with a discount of x % + rest of the description
    "valid_until": "",        // exactly 7 days from today
    "reasons": []             // reasons must reference the guest data
}}

DATE RULES:
- "valid_until" must be exactly 7 days from today.
- Use the format: "Dec 20, 2025".
"""

    response = client.chat.completions.create(
        model=AI_MODEL,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.3,
    )

    content = response.choices[0].message.content.strip()

    # Try to parse JSON safely
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        # Sometimes the model wraps JSON in code blocks, remove them
        content_clean = content.strip("```json").strip("```").strip()
        try:
            return json.loads(content_clean)
        except json.JSONDecodeError:
            # Fallback if still invalid
            return {
                "offer_title": "Default Offer",
                "description": "Fallback due to parsing failure.",
                "discount_value": "5%",
                "valid_until": "2025-12-31",
                "reasons": ["Model returned invalid JSON"]
            }

