# Briefly

Briefly is a personalized news aggregator. Create an account, choose the news topics you care about, and get short AI-generated summaries of recent articles.

## Live demo

- **Full Deployed Project Link: [https://briefly-frontend-pi.vercel.app/]**

- **Backend API:** [https://briefly-s3el.onrender.com/](https://briefly-s3el.onrender.com/)

The backend also provides interactive API documentation at `/docs` and a health endpoint at `/health`.

## Features

- Sign up, log in, and log out
- Choose interests from topics such as technology, finance, science, sports, and politics
- Fetch recent stories from Google News RSS
- Generate article summaries with Groq
- Save user accounts and preferences in MongoDB

## Tech stack

- **Frontend:** Streamlit app (`frontend/app.py`) and a static HTML/CSS/JavaScript version for Vercel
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

The frontend is plain static HTML, CSS, and JavaScript. Set `window.BRIEFLY_API_URL` in `frontend/config.js` to `http://127.0.0.1:8000`, then serve the `frontend` folder with any local static server. For example, if Node.js is installed:

```powershell
npx serve frontend
```

Open the local URL printed by the server. The API must allow requests from that origin; for local development, the current FastAPI CORS configuration allows all origins.

### Optional: run the Streamlit frontend

The original Streamlit app is still available in `frontend/app.py` and remains unchanged. In a second PowerShell window:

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

### Frontend on Vercel

1. Push this repository to GitHub and import it in [Vercel](https://vercel.com/new).
2. In the project setup, set **Root Directory** to `frontend`.
3. Use the **Other** framework preset. Leave the build command blank and the output directory as `.` (the static files are already ready to serve).
4. Before deploying, set `window.BRIEFLY_API_URL` in `frontend/config.js` to the public HTTPS URL of your FastAPI backend. The current value points to the existing Render demo API. Commit and push this setting so Vercel redeploys.
5. Deploy. Vercel serves `index.html` and the adjacent CSS and JavaScript files; no build step or frontend secrets are needed.

After the first deployment, copy the Vercel site URL and replace `allow_origins=["*"]` in `backend/main.py` with that exact origin (for example, `https://your-project.vercel.app`). Add any Vercel preview or custom domain origins you use. Redeploy the backend after changing CORS. The browser calls the backend directly, so CORS must allow the Vercel origin.

The frontend stores its access token in browser local storage, matching the previous browser-persistent session behavior. Keep database, Groq, and JWT credentials only on the backend; they do not belong in `config.js` or Vercel frontend settings.

## Demo safety

This is a learning/demo project. Use test accounts and avoid entering sensitive personal information. Keep MongoDB credentials, the Groq API key, and the JWT secret private. Public news requests use external services and can consume API resources.

## License

No license has been specified for this repository yet.
