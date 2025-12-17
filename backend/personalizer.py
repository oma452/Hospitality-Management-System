import os 
from dotenv import load_dotenv 
from openai import AzureOpenAI 


load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), ".env"))

AI_ENDPOINT = os.getenv("AZURE_AI_ENDPOINT")
AI_KEY = os.getenv("AZURE_AI_KEY")
AI_MODEL = os.getenv("AZURE_AI_MODEL")
AI_API_VERSION = os.getenv("AZURE_AI_API_VERSION")



# FIXED CLIENT FOR AZURE AI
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

