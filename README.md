# CinePass

Movie ticket booking capstone with a Node.js/MongoDB API and Next.js/Tailwind UI.

## Run with Docker Compose

From this directory:

Copy the root `.env.example` to `.env` and set `JWT_SECRET` and `GCS_BUCKET_NAME`.

```sh
docker compose up --build
```

Open `http://localhost:3000`; the API health endpoint is `http://localhost:5000/api/health`. Compose starts a local MongoDB database and routes the UI's `/api` requests to the API container. MongoDB data is kept in the `mongo_data` volume.

To use profile image and poster uploads locally, configure GCS and mount your local Application Default Credentials. In PowerShell:

```powershell
gcloud auth application-default login
$env:GCP_ADC_FILE = "$env:APPDATA\gcloud\application_default_credentials.json"
$env:GCS_BUCKET_NAME = "your-private-bucket-name"
docker compose -f docker-compose.yml -f docker-compose.gcs.yml up --build
```

The base Compose setup works without GCS credentials, but image upload endpoints require GCS access. SMTP variables can be supplied through your shell or a local `.env` file; without SMTP, development mode logs email previews.

## Deploy to GCP

The API and UI each have a production Dockerfile. `cloudbuild.yaml` builds and pushes both images to Artifact Registry, deploys separate Cloud Run services, wires the UI's `/api` proxy to the API service, and updates the API's email verification origin. Configure the one-time GCP prerequisites and connect a GitHub Cloud Build trigger using the steps in [GCP deployment](deploy/gcp.md).
