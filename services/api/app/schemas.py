from pydantic import BaseModel, ConfigDict, Field


def to_camel(value: str) -> str:
    head, *tail = value.split("_")
    return head + "".join(part.capitalize() for part in tail)


class CamelModel(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
        from_attributes=True,
        alias_generator=to_camel,
    )


class RegisterRequest(CamelModel):
    email: str
    password: str = Field(min_length=8)
    full_name: str
    role: str = "candidate"
    organization_name: str | None = None


class LoginRequest(CamelModel):
    email: str
    password: str


class ProfileUpdateRequest(CamelModel):
    headline: str
    summary: str
    skills: list[str]
    rate_min: int
    rate_max: int
    location: str
    visibility: str
    resume_text: str = ""
    preferred_roles: list[str] = Field(default_factory=list)


class AiSettingsRequest(CamelModel):
    ai_mode: str
    consent_embeddings: bool


class AssistJobRequest(CamelModel):
    prompt: str


class AssistProfileRequest(CamelModel):
    profile_text: str


class AssistPromptRequest(CamelModel):
    prompt: str


class OrganizationUpdateRequest(CamelModel):
    summary: str
    industry: str
    location: str = "Remote"


class JobMutationRequest(CamelModel):
    title: str
    summary: str
    location: str
    remote: bool
    employment_type: str
    compensation_min: int
    compensation_max: int
    skills: list[str]
    responsibilities: list[str]
    requirements: list[str]
    placement_type: str = "organic"


class ApplicationCreateRequest(CamelModel):
    job_id: str
    cover_note: str = ""
    source_label: str = "organic"


class DisputeCreateRequest(CamelModel):
    job_id: str | None = None
    retrieval_record_id: str | None = None
    category: str
    summary: str
    context: dict = Field(default_factory=dict)


class ConfigUpdateRequest(CamelModel):
    lexical_weight: float
    semantic_weight: float
    structured_weight: float
    dense_enabled: bool
    llm_fit_weight: float = 0.2
    explanation_mode: str


class ApplicationStatusUpdateRequest(CamelModel):
    status: str


class BillingUpgradeRequest(CamelModel):
    plan_name: str


class SavedSearchRequest(CamelModel):
    label: str
    query: dict


class ApiKeyRequest(CamelModel):
    label: str
    scopes: list[str]


class DisputeStatusRequest(CamelModel):
    status: str


class Envelope(CamelModel):
    data: dict | list
