from openai import AzureOpenAI
from keyvault import get_secret

AI_ENDPOINT = get_secret("AZURE-AI-ENDPOINT")
AI_KEY = get_secret("AZURE-AI-KEY")
AI_MODEL = get_secret("AZURE-AI-MODEL")
AI_API_VERSION = get_secret("AZURE-AI-API-VERSION")


client = AzureOpenAI(
    api_key=AI_KEY,
    azure_endpoint=AI_ENDPOINT,
    api_version=AI_API_VERSION
)



def generate_offer(guest: dict) -> dict:
    import json

    prompt = f"""
You are an AI model generating personalized offers for a hotel CRM.

Guest data:
{guest}

STRICTLY respond with a JSON object ONLY. Do not add any explanations, extra text, or formatting outside the braces.
The JSON schema must be:

{{
    "offer_title": "",
    "description": "",
    "discount_value": "",
    "valid_until": "",
    "reasons": []
}}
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

