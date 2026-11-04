# SugarBliss MongoDB ERD

Open [SugarBliss-ERD.drawio](SugarBliss-ERD.drawio) with diagrams.net / draw.io. The file contains three editable pages:

1. **ERD Overview** — the eight MongoDB collections and their references.
2. **Commerce Fields** — full Product and Order fields, including embedded review, order item, and shipping address structures.
3. **Accounts and Requests** — full User, Voucher, ShippingQuote, SpecialOrder, ContactMessage, and Category fields.

Solid connectors represent Mongoose `ObjectId` references. Dashed connectors represent relationships stored in reference arrays. Embedded subdocuments are listed within their parent collection. MongoDB does not enforce these references as relational foreign keys.

Regenerate the diagram after schema changes by running from the project root:

```powershell
node docs/diagrams/build-erd.js
```

The diagram is derived from the Mongoose models in `server/models/`; it contains schema definitions only and no production database records or credentials.
