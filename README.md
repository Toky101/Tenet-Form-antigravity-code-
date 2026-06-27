# Tenant Portal Node.js Frontend

This is a functional Node.js frontend based on the dashboard screenshot. It uses a dependency-free Node server and browser-side JavaScript, so it runs without installing packages.

## Run

```powershell
cd D:\weigthScale.CPP\tenant-portal
npm start
```

Open:

```text
http://127.0.0.1:3000
```

If port `3000` is busy:

```powershell
$env:PORT=3001
npm start
```

## What Works

- Sidebar navigation for Dashboard, Rent & Payments, Maintenance, Notices, and Profile.
- Notification toggle and bell button.
- Rent payment modal with validation and payment history update.
- Maintenance request modal with new request creation.
- Open/close maintenance request actions.
- Notices inbox with mark-read, mark-unread, and mark-all-read actions.
- Dashboard metric cards and View all buttons.
- Profile save action that updates the visible tenant name.
- Receipt download button.
- Logout demo action.

## Project Structure

```text
tenant-portal/
  package.json
  server.js
  README.md
  public/
    index.html
    styles.css
    app.js
```

## Notes

The app stores demo data in browser memory. Refreshing the page restores the original sample tenant data. To connect it to a real backend later, replace the arrays in `public/app.js` with API calls and keep the existing render functions.
