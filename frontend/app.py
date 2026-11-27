import os
import requests
import streamlit as st
from streamlit_local_storage import LocalStorage


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

st.set_page_config(
    page_title="Briefly",
    page_icon="📰",
    layout="centered"
)

API_URL = os.getenv(
    "BACKEND_URL",
    "http://127.0.0.1:8000"
).rstrip("/")

DOMAINS = [
    "Technology",
    "Artificial Intelligence",
    "Finance",
    "Business",
    "Startups",
    "Science",
    "Sports",
    "Politics",
    "Entertainment"
]


# --------------------------------------------------
# SESSION STATE
# --------------------------------------------------

local_storage = LocalStorage()
TOKEN_STORAGE_KEY = "briefly_access_token"

for key, default in {
    "token": None,
    "user": None,
    "news": None
}.items():

    if key not in st.session_state:
        st.session_state[key] = default

# Streamlit session state is reset by a full browser refresh. Restore the
# access token from this browser's local storage before rendering auth screens.
if not st.session_state.token:
    saved_token = local_storage.getItem(TOKEN_STORAGE_KEY)
    if saved_token:
        st.session_state.token = saved_token


# --------------------------------------------------
# API REQUEST HELPER
# --------------------------------------------------

def api_request(method, endpoint, **kwargs):

    headers = kwargs.pop("headers", {})

    if st.session_state.token:

        headers["Authorization"] = (
            f"Bearer {st.session_state.token}"
        )

    try:

        response = requests.request(
            method,
            f"{API_URL}{endpoint}",
            headers=headers,
            timeout=180,
            **kwargs
        )

        if response.status_code == 401:

            st.session_state.token = None
            st.session_state.user = None
            st.session_state.news = None
            local_storage.deleteItem(TOKEN_STORAGE_KEY)

            st.error(
                "Session expired. Please login again."
            )

            st.rerun()

        response.raise_for_status()

        return response.json()

    except requests.RequestException as error:

        message = (
            "Something went wrong. "
            "Check whether the backend is running."
        )

        if getattr(error, "response", None) is not None:

            try:

                message = error.response.json().get(
                    "detail",
                    message
                )

            except ValueError:
                pass

        st.error(message)

        return None


# --------------------------------------------------
# LOGIN
# --------------------------------------------------

def login_user(email, password):

    data = api_request(
        "POST",
        "/auth/login",
        json={
            "email": email,
            "password": password
        }
    )

    if data:

        st.session_state.token = data["access_token"]
        local_storage.setItem(TOKEN_STORAGE_KEY, st.session_state.token)

        user = api_request(
            "GET",
            "/me"
        )

        if user:

            st.session_state.user = user
            st.session_state.news = None

            st.rerun()

        st.session_state.token = None


# --------------------------------------------------
# SIGNUP
# --------------------------------------------------

def signup_user(name, email, password):

    data = api_request(
        "POST",
        "/auth/signup",
        json={
            "name": name,
            "email": email,
            "password": password
        }
    )

    if data:

        st.session_state.token = data["access_token"]
        local_storage.setItem(TOKEN_STORAGE_KEY, st.session_state.token)

        user = api_request(
            "GET",
            "/me"
        )

        if user:

            st.session_state.user = user
            st.session_state.news = None

            st.rerun()

        st.session_state.token = None


# --------------------------------------------------
# LOGOUT
# --------------------------------------------------

def logout_user():

    try:

        response = requests.post(
            f"{API_URL}/auth/logout",

            headers={
                "Authorization": (
                    f"Bearer {st.session_state.token}"
                )
            },

            timeout=15
        )

        response.raise_for_status()

        st.success(
            "Logged out successfully!"
        )

    except requests.RequestException:

        st.warning(
            "Server logout could not be confirmed. "
            "Your local session will be cleared."
        )

    finally:

        st.session_state.token = None
        st.session_state.user = None
        st.session_state.news = None
        local_storage.deleteItem(TOKEN_STORAGE_KEY)

    st.rerun()


# =====================================================
# AUTHENTICATION SCREEN
# =====================================================

if not st.session_state.token:

    st.title("📰 Briefly")

    st.caption(
        "Your interests. Your news. Without the noise."
    )

    st.divider()

    choice = st.radio(
        "Welcome",
        ["Login", "Sign Up"],
        horizontal=True
    )

    # ---------------- LOGIN FORM ----------------

    if choice == "Login":

        st.subheader("Welcome back")

        with st.form("login_form"):

            email = st.text_input("Email")

            password = st.text_input(
                "Password",
                type="password"
            )

            submitted = st.form_submit_button(
                "Login",
                use_container_width=True
            )

            if submitted:

                if not email or not password:

                    st.warning(
                        "Enter email and password."
                    )

                else:

                    login_user(
                        email.strip(),
                        password
                    )

    # ---------------- SIGNUP FORM ----------------

    else:

        st.subheader("Create your account")

        with st.form("signup_form"):

            name = st.text_input("Full Name")

            email = st.text_input("Email")

            password = st.text_input(
                "Password",
                type="password"
            )

            confirm_password = st.text_input(
                "Confirm Password",
                type="password"
            )

            submitted = st.form_submit_button(
                "Create Account",
                use_container_width=True
            )

            if submitted:

                if not name or not email or not password:

                    st.warning(
                        "Please fill all fields."
                    )

                elif password != confirm_password:

                    st.error(
                        "Passwords do not match."
                    )

                elif len(password) < 8:

                    st.error(
                        "Password must contain at least 8 characters."
                    )

                else:

                    signup_user(
                        name.strip(),
                        email.strip(),
                        password
                    )


# =====================================================
# DASHBOARD
# =====================================================

else:

    # Fetch user profile

    if not st.session_state.user:

        st.session_state.user = api_request(
            "GET",
            "/me"
        )

    user = st.session_state.user

    if user:

        # ---------------- HEADER ----------------

        st.title("📰 Briefly")

        col1, col2 = st.columns([3, 1])

        with col1:

            st.write(
                f"Welcome, **{user['name']}**!"
            )

        with col2:

            if st.button("Logout"):

                logout_user()

        st.caption(user["email"])

        st.divider()

        # ---------------- INTERESTS ----------------

        st.subheader("Your Interests")

        selected = st.multiselect(
            "Choose the domains you want news from",
            DOMAINS,
            default=user.get("domains", [])
        )

        if st.button(
            "Save Interests",
            use_container_width=True
        ):

            if not selected:

                st.warning(
                    "Select at least one domain."
                )

            else:

                data = api_request(
                    "PUT",
                    "/preferences",
                    json={
                        "domains": selected
                    }
                )

                if data:

                    st.session_state.user["domains"] = selected

                    st.session_state.news = None

                    st.success(
                        "Interests saved successfully!"
                    )

        st.divider()

        # ---------------- NEWS FEED ----------------

        st.subheader("Your Daily Brief")

        if st.button(
            "Get My News",
            use_container_width=True
        ):

            if not selected:

                st.warning(
                    "Select your interests first."
                )

            else:

                with st.spinner(
                    "Fetching and summarising your news..."
                ):

                    data = api_request(
                        "GET",
                        "/news"
                    )

                    if data:

                        st.session_state.news = data["news"]

                        if data.get("failed_domains"):

                            st.warning(
                                "Could not fetch news for: "
                                + ", ".join(data["failed_domains"])
                            )

        # ---------------- DISPLAY NEWS ----------------

        if st.session_state.news is not None:

            news = st.session_state.news

            if not news:

                st.info(
                    "No articles found. Try again later."
                )

            grouped = {}

            for article in news:

                grouped.setdefault(
                    article["domain"],
                    []
                ).append(article)

            for domain, articles in grouped.items():

                st.header(domain)

                for index, article in enumerate(
                    articles[:5],
                    start=1
                ):

                    # Headline

                    st.markdown(
                        f"**{index}. {article['title']}**"
                    )

                    # Source and date

                    metadata = " · ".join(
                        part for part in [
                            article.get("source"),
                            article.get("published")
                        ] if part
                    )

                    if metadata:
                        st.caption(metadata)

                    # Conversational summary

                    st.write(
                        article["summary"]
                    )

                    # Original article

                    st.markdown(
                        f"[Read full article →]({article['link']})"
                    )

                    st.write("")

                st.divider()

        st.divider()

        st.caption(
            "Briefly | Personalised news, simplified."
        )
