from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field

class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=60, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(min_length=12, max_length=128)

class LoginRequest(BaseModel):
    username: str
    password: str

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    role: Literal["user", "admin"]
    is_active: bool

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int

class LogoutOut(BaseModel):
    message: str = "Session token revoked"
