#!/bin/bash
# deploy-ai-superagent.sh — deploy Gemini proxy to Google Cloud Run
# Run: chmod +x deploy-ai-superagent.sh && ./deploy-ai-superagent.sh

set -e

PROJECT_ID="YOUR_GCP_PROJECT"
REGION="europe-west2"
SERVICE="azania-ai-superagent"
IMAGE_URI="gcr.io/$PROJECT_ID/$SERVICE:latest"

echo "Building Docker image..."
gcloud builds submit --tag $IMAGE_URI --project $PROJECT_ID ./ai-proxy

echo "Deploying to Cloud Run..."
gcloud run deploy $SERVICE \
  --image $IMAGE_URI \
  --region $REGION \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars="SUPABASE_URL=YOUR_SUPABASE_URL" \
  --set-env-vars="GEMINI_API_KEY=YOUR_GEMINI_KEY" \
  --set-secrets="SUPABASE_SERVICE_KEY=supabase-service-key:latest" \
  --min-instances=1 \
  --max-instances=10 \
  --cpu=1 \
  --memory=1Gi \
  --concurrency=80 \
  --timeout=30s \
  --project $PROJECT_ID

echo "Health check:"
gcloud run services describe $SERVICE \
  --region $REGION \
  --format="value(status.url)"
