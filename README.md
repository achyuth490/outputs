# Threadline local demo

Threadline is a small customer journey friction and recovery demo. It uses Node.js built-in modules and a local JSON file, so no database account, API key, or package install is needed for this version.

## Run it in VS Code

1. Open the `outputs` folder in VS Code.
2. Open **Terminal → New Terminal**.
3. Run `npm start`.
4. Open `http://localhost:3000` in your browser.
5. Keep the terminal open while using the site. Press `Ctrl+C` in that terminal to stop it.

Do not open `index.html` with Live Server for this version. The page calls the local API, so open it through `http://localhost:3000`.

## Project files

- `index.html`, `styles.css`, `app.js`: the browser experience.
- `server.mjs`: local web server and API.
- `data/journeys.json`: created automatically on first run; holds sample customer sessions and approved demo recovery actions.

## Demo flow

Click **Run AI investigation**, choose a sample session, inspect the journey events and the evidence-linked friction explanation, edit the suggested message if you like, then approve it. Approval is saved in the local JSON file; it does not send a message to a customer.

The current cause analysis uses transparent demo rules. It is not a connected AI model and does not use real customer data. The API boundary is ready for a model provider to be added as a separate step.

## Deploy a hackathon demo

Push the project to a GitHub repository first. From the repository root, keep the `outputs` folder and `render.yaml` at the top level.

### Backend on Render

1. In Render, choose **New → Blueprint** and connect the GitHub repository containing `render.yaml`.
2. Create the `threadline-demo-api` web service from the Blueprint and wait for it to deploy.
3. Copy the service URL, for example `https://threadline-demo-api.onrender.com`.
4. Once the Vercel site URL exists, set Render's `FRONTEND_ORIGIN` environment variable to that exact `https://...vercel.app` origin and redeploy.

### Frontend on Vercel

1. Import the same GitHub repository in Vercel.
2. Set **Root Directory** to `outputs` and deploy it as a static site (no build command needed).
3. Copy the Vercel site URL, edit `config.js`, and set `window.THREADLINE_API_URL` to the Render service URL (no trailing slash).
4. Commit and push that change so Vercel redeploys.
5. Set Render's `FRONTEND_ORIGIN` to the Vercel URL as described above. Reload the Vercel site and check **Run AI investigation**.

Render's free web services use an ephemeral filesystem and can spin down when idle. The demo recreates its sample data after a restart; recovery approvals are not durable on free storage. Do not put real customer data in this demo. See [Render's free instance limitations](https://render.com/docs/free).
