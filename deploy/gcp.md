# Deploy CinePass to Cloud Run from GitHub

Cloud Build can use this repository's root `cloudbuild.yaml` to build both containers and deploy them to Cloud Run when a configured GitHub branch receives a push. You still need to configure the GCP project, secrets, IAM, Artifact Registry, and the repository trigger once.

## One-time GCP setup

1. Choose a GCP project and region. Enable Cloud Run, Cloud Build, Artifact Registry, Secret Manager, and Cloud Storage APIs.
2. Create a private GCS bucket. Create a user-managed runtime service account named `cinepass-runtime` and grant it `roles/storage.objectUser` on the bucket.
3. Grant that runtime service account `roles/secretmanager.secretAccessor` for the secrets listed below. Do not put service account key files in GitHub.
4. Create an Artifact Registry Docker repository named `cinepass` in the same region you will use for Cloud Run.
5. Create these Secret Manager secrets and add their values:
   - `mongodb-uri`: MongoDB connection string. Allow the Cloud Run service to reach the database.
   - `jwt-secret`: strong random signing secret.
   - `smtp-host`: SMTP provider hostname.
   - `smtp-user`: SMTP username.
   - `smtp-pass`: SMTP password or provider SMTP key.
6. Grant the Cloud Build trigger's service account permission to push to Artifact Registry (`roles/artifactregistry.writer`), deploy Cloud Run (`roles/run.admin`), and act as the runtime service account (`roles/iam.serviceAccountUser`).

## Connect GitHub

In the Google Cloud console, connect the GitHub repository to Cloud Build and create a trigger for the deployment branch (commonly `main`). Set its build configuration to the repository's root `cloudbuild.yaml`.

Set or confirm these build substitutions in the trigger:

| Substitution | Value |
| --- | --- |
| `_REGION` | Region for Artifact Registry and Cloud Run, for example `us-central1` |
| `_AR_REPOSITORY` | `cinepass` (or the repository name you created) |
| `_API_SERVICE` | `cinepass-api` |
| `_UI_SERVICE` | `cinepass-ui` |
| `_GCS_BUCKET_NAME` | Your private bucket name |
| `_RUNTIME_SERVICE_ACCOUNT` | `cinepass-runtime@YOUR_PROJECT_ID.iam.gserviceaccount.com` |
| `_MAIL_FROM` | Sender address authorized by your SMTP provider, such as `CinePass <tickets@your-domain.example>` |

The first trigger run deploys the API, obtains its Cloud Run URL, builds the UI with an internal Next.js rewrite to that API, deploys the UI, then sets the API's `CLIENT_URL` to the deployed UI origin. Both Cloud Run services are public so browsers can reach the site and API; booking/profile/admin routes still require CinePass JWT authorization. The API's movie catalogue and poster endpoint are public by design.

## What is not in GitHub

MongoDB data, GCS objects, SMTP credentials, JWT signing secrets, and GCP service-account permissions live outside the repository. Cloud Build reads the sensitive runtime values from Secret Manager. A Cloud Run runtime service account provides GCS access through Application Default Credentials.

For GCS permissions and attached service-account authentication, see Google's [Cloud Storage upload permissions](https://docs.cloud.google.com/storage/docs/uploading-objects-from-memory) and [Application Default Credentials guidance](https://docs.cloud.google.com/docs/authentication/application-default-credentials). For GitHub-triggered builds, see [Cloud Run continuous deployment](https://docs.cloud.google.com/run/docs/continuous-deployment).
