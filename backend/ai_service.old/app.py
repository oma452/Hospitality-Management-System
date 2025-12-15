from fastapi import FastAPI
from pydantic import BaseModel
from personalizer import generate_offer

app = FastAPI(
    title="AI Personalizer Service",
    description="Microservice using Azure Phi-4-Mini-Instruct",
    version="1.0.0"
)


class Guest(BaseModel):
    name: str
    loyalty: str
    avg_spend: float
    preferences: list
    season: str


@app.get("/")
def root():
    return {"message": "AI Personalizer (Phi-4-mini-instruct) is running"}


@app.post("/generate-offer")
def personalize(guest: Guest):
    guest_dict = guest.dict()
    offer = generate_offer(guest_dict)
    return {"offer": offer}
