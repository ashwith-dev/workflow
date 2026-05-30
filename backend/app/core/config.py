import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from supabase import create_client, Client

class Settings(BaseSettings):
    """
    Validates and loads environment variables from the .env file.
    If these variables are missing, FastAPI will fail to start, preventing runtime errors.
    """
    GROQ_API_KEY: str
    SUPABASE_URL: str
    SUPABASE_KEY: str

    # Configure Pydantic to read from the .env file in the root backend directory
    # extra="ignore" allows for other variables in the .env file without crashing
    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env"), 
        env_file_encoding="utf-8", 
        extra="ignore"
    )

# Instantiate the settings object to be imported across the application
settings = Settings()

# Initialize the Supabase client globally with a safety failsafe for placeholders.
supabase = None
try:
    if settings.SUPABASE_URL and "your-project-id" not in settings.SUPABASE_URL and settings.SUPABASE_KEY != "your_supabase_anon_key_here":
        supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
    else:
        print("Supabase credentials are unconfigured or placeholder. In-memory local fallback active.")
except Exception as exc:
    print(f"Failed to initialize Supabase client: {exc}. In-memory local fallback active.")

import threading
# Thread-safe global in-memory database store for logs fallback
IN_MEMORY_LOGS = []
logs_lock = threading.Lock()