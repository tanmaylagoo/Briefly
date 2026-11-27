# Briefly

Briefly is a personalized news aggregator. Create an account, choose the news topics you care about, and get short AI-generated summaries of recent articles.

## Live demo

- **Frontend:** [https://briefly-hhc9fpk6bzfg6mzkjvhcmr.streamlit.app/](https://briefly-hhc9fpk6bzfg6mzkjvhcmr.streamlit.app/)
- **Backend API:** [https://briefly-s3el.onrender.com/](https://briefly-s3el.onrender.com/)

The backend also provides interactive API documentation at `/docs` and a health endpoint at `/health`.

## Features

- Sign up, log in, and log out
- Choose interests from topics such as technology, finance, science, sports, and politics
- Fetch recent stories from Google News RSS
- Generate article summaries with Groq
- Save user accounts and preferences in MongoDB

## Tech stack

- **Frontend:** Streamlit
- **Backend:** FastAPI
- **Database:** MongoDB
- **News and summaries:** Google News RSS, Trafilatura, and Groq
- **Authentication:** JWT access tokens and Argon2 password hashing

## Run locally

You need Python installed, a MongoDB connection string, and a Groq API key.

### 1. Configure the backend

In PowerShell, from the project root:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Create `backend/.env` with your own credentials:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-address>/?retryWrites=true&w=majority
GROQ_API_KEY=<your-groq-api-key>
GROQ_MODEL=openai/gpt-oss-120b
JWT_SECRET=<a-long-random-secret>
JWT_EXPIRE_MINUTES=1440
```

Start the API from the `backend` directory:

```powershell
uvicorn main:app --reload
```

The API will be available at `http://127.0.0.1:8000`; its docs are at `http://127.0.0.1:8000/docs`.

### 2. Start the frontend

Open a second PowerShell window from the project root:

```powershell
cd frontend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
$env:BACKEND_URL = "http://127.0.0.1:8000"
streamlit run app.py
```

Streamlit will print the local frontend URL, usually `http://localhost:8501`.

## Deployment configuration

The frontend and backend are deployed as separate services. Configure these values in your hosting provider's environment or secret settings; do not commit credentials to Git.

### Backend

Set the following environment variables:

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string |
| `GROQ_API_KEY` | Groq API key used to generate summaries |
| `GROQ_MODEL` | Groq model name; defaults to `openai/gpt-oss-120b` |
| `JWT_SECRET` | Secret used to sign access tokens |
| `JWT_EXPIRE_MINUTES` | Token lifetime in minutes; defaults to `1440` |

### Frontend

Set `BACKEND_URL` to the backend's public HTTPS URL, for example:

```text
BACKEND_URL=https://briefly-s3el.onrender.com
```

## Demo safety

This is a learning/demo project. Use test accounts and avoid entering sensitive personal information. Keep MongoDB credentials, the Groq API key, and the JWT secret private. Public news requests use external services and can consume API resources.

## License

No license has been specified for this repository yet.
