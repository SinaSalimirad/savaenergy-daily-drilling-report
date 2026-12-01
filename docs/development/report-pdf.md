# Daily report PDF

Open **Daily Reports**, then choose **Download PDF** from the report's actions. The download uses the saved data for the selected report. Inventory continues on additional pages when needed.

Start the local renderer with `docker compose up -d gotenberg`. The API reads `PDF_RENDERER_URL`, which defaults to `http://127.0.0.1:9030`. Set it to the private Gotenberg URL when deploying the API and renderer together.

For local development with an installed browser, set `PDF_CHROMIUM_PATH` in `apps/api/.env` and restart the API. For example, on Windows use `PDF_CHROMIUM_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"`. This setting selects the standalone browser for PDF rendering.

The export uses current project prices to calculate historical costs because the app stores one price per project product. A total is blank when a chargeable item has no price. Fields such as drilling remarks, activity hours and equipment running hours remain blank until the app records those values.
