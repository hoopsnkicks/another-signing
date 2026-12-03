# GitHub Pages deployment

Apps Script:
1. Replace your combined server code with Code.gs from this package. Remove old duplicate server functions. Keep the existing FirstPhiladelphia and GlobalLeadership HTML files in Apps Script if you also want its /exec?school=... pages to work.
2. Run setupSchools_ if not already done. Verify the map centers and fill in latitude/longitude and centerConfirmed for BOTH schools. This package leaves them unconfirmed, so sign-ins remain blocked until configured.
3. Test with testMode: true first; verify both school test tabs, then set false and update deployment.
4. Deploy > Manage deployments > pencil > Version: New version. Execute as: Me. Who has access: Anyone (if permitted by your organization). Save with Deploy. Use the SAME existing deployment so its URL stays the same. If your organization requires Google sign-in, this cookie-free GitHub integration will not work as provided; do not assume organization-only access is sufficient.

GitHub:
1. Upload ONLY index.html, first-philadelphia.html and global-leadership.html to the repository publishing folder. Code.gs belongs in Apps Script.
2. Settings > Pages > Deploy from a branch > main > /(root) > Save (or preserve an existing working publishing source).
3. Commit changes. Check the Actions tab for completion.
4. Open the Pages URL. The homepage links to the two schools. Their direct paths are /first-philadelphia.html and /global-leadership.html under your Pages base URL.
5. On-site, request a code, sign in, and confirm the correct attendance/test tab. Do not share live links before both tests pass.

The supplied deployment URL is already embedded in both school pages in standard /macros/s/.../exec form. Never place attendance records in the GitHub repository.

This is a replacement package for the combined two-school project. Lindley remains separate. Existing dashboard formulas are not modified. The browser uses readable JSON responses; no no-cors mode and no false success for unreadable responses. Network/deployment permissions and cross-origin responses still need live browser verification. A network failure after submitting may leave an attendance row written; check the sheet before retrying.
