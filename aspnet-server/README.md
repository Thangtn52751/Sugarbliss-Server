# SugarBliss ASP.NET Core MVC server

This is a separate ASP.NET Core MVC entry point. It forwards incoming HTTP requests to the existing SugarBliss Node.js API, preserving its authentication, product, order, payment, delivery, voucher, review, chatbox, and admin behavior while the existing backend remains in place.

## Run

1. Start the existing backend from `server/` with `npm start` (it listens on port `3000` by default).
2. In this directory, run `dotnet run`.
3. Send requests to the ASP.NET server URL printed by .NET. Requests are passed through to the Node.js API.

The upstream URL defaults to `http://localhost:3000`. Override it with the `SugarBliss__BackendBaseUrl` environment variable or in `appsettings.json`.
