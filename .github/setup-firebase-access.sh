#!/usr/bin/env bash
# Run once by the owner in Google Cloud Shell. Lets the "Daily deploy" workflow on the main branch of
# vardhate/vardhate-website publish to Firebase Hosting. It creates no password or key file.
set -euo pipefail

PROJECT_ID="${1:-vardhate-website-hosting}"
REPO_ID="1306444599" # GitHub's fixed number for vardhate/vardhate-website
POOL=github
PROVIDER=vardhate-website
ACCOUNT="github-deploy@${PROJECT_ID}.iam.gserviceaccount.com"

PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"

gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  cloudresourcemanager.googleapis.com firebasehosting.googleapis.com --project "$PROJECT_ID"

gcloud iam service-accounts describe "$ACCOUNT" --project "$PROJECT_ID" >/dev/null 2>&1 ||
  gcloud iam service-accounts create github-deploy --project "$PROJECT_ID" --display-name "GitHub daily deploy"

gcloud iam workload-identity-pools describe "$POOL" --project "$PROJECT_ID" --location global >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools create "$POOL" --project "$PROJECT_ID" --location global --display-name "GitHub"

# Only this repository, and only its main branch, can sign in
gcloud iam workload-identity-pools providers describe "$PROVIDER" --project "$PROJECT_ID" --location global \
  --workload-identity-pool "$POOL" >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" --project "$PROJECT_ID" --location global \
    --workload-identity-pool "$POOL" --display-name "vardhate-website" \
    --issuer-uri "https://token.actions.githubusercontent.com" \
    --attribute-mapping "google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
    --attribute-condition "assertion.repository_id == '${REPO_ID}' && assertion.ref == 'refs/heads/main'"

# A new account can take a few seconds to be usable, so try a few times
retry() { for _ in 1 2 3 4 5; do "$@" >/dev/null && return; sleep 8; done; "$@" >/dev/null; }

for ROLE in roles/firebasehosting.admin roles/serviceusage.serviceUsageConsumer roles/serviceusage.apiKeysViewer; do
  retry gcloud projects add-iam-policy-binding "$PROJECT_ID" --member "serviceAccount:${ACCOUNT}" --role "$ROLE" --condition None
done
retry gcloud iam service-accounts add-iam-policy-binding "$ACCOUNT" --project "$PROJECT_ID" \
  --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL}/attribute.repository_id/${REPO_ID}"

echo
echo "Done. Send Claude this line (it is not a secret):"
echo "Project ${PROJECT_ID}, number ${PROJECT_NUMBER}"
