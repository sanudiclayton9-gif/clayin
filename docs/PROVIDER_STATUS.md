# Provider status and integration checklist

| Provider / route | Current code status | Required before live use |
|---|---|---|
| EcoCash Diaspora incoming funds | Not integrated | Written provider confirmation, approved merchant route, API docs/sandbox, settlement account |
| Sasai incoming funds | Not integrated | Confirm product relationship, official merchant route, API docs/sandbox |
| EcoCash local payout | Adapter placeholder | Merchant API approval, credentials, sandbox certification, production permission |
| Paynow collection | Adapter placeholder | Confirm account features, official docs, sandbox and callback verification |
| Paynow payout | Unverified | Written confirmation that the merchant account supports disbursement |
| Bank payout | Adapter placeholder | Bank agreement, API access, settlement and reconciliation process |
| WhatsApp inbound | Telerivet webhook implementation | Valid Telerivet credentials, webhook URL/secret/project configuration and real incoming-message testing |
| WhatsApp outbound | Telerivet REST API adapter implemented; disabled until tested | Valid Telerivet API key/project ID/WhatsApp route ID, route approval and real delivery testing |

Automated WhatsApp replies are not implemented. The webhook stores incoming Telerivet messages for later processing only. Transaction notifications are not currently connected to the outbound adapter.

Never describe a row as live until a real provider test and independent reconciliation have passed.
