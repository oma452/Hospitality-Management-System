import os
from azure.identity import DefaultAzureCredential
from azure.keyvault.secrets import SecretClient

KEY_VAULT_URL = os.getenv("KEY_VAULT_URL")

if not KEY_VAULT_URL:
    raise RuntimeError("KEY_VAULT_URL is not set")

credential = DefaultAzureCredential()
client = SecretClient(vault_url=KEY_VAULT_URL, credential=credential)

def get_secret(name: str) -> str:
    return client.get_secret(name).value
