# Security and data protection

This system is built to help private clinics in Egypt meet the requirements of the Personal Data Protection Law (Law No. 151 of 2020), under which health data is "sensitive personal data". Software alone doesn't make a clinic compliant; the clinic is the data controller and is responsible for its policies, patient consent and staff training.

## What the system does

| Requirement | How it's handled |
|---|---|
| Data stays under the clinic's control | Runs on the clinic's own computer. Nothing is sent to any outside server. |
| Access only for authorised staff | Personal accounts with roles: **admin** (everything), **doctor** (clinical + billing + reports), **nurse** (patients, appointments, read-only clinical), **reception** (patients' contact details, appointments, billing; no clinical notes). |
| Accountability | The audit log records sign-ins, every opening of a patient file, visit or uploaded file, every change, printed prescriptions and backup downloads. |
| Password protection | Passwords are hashed with bcrypt (cost 12). Five wrong attempts lock the username for 5 minutes. Sessions expire after 12 hours. |
| File safety | Uploaded files are only served to signed-in staff, never from a public folder. Only images and PDFs up to 15 MB are accepted. |
| Availability | Automatic nightly backups with 30-day retention, and a tested restore procedure. |
| Financial records | Patients with invoices can't be deleted; invoices are voided, not erased. |

## What the clinic should do

1. Give every staff member their own account and disable it when they leave.
2. Keep the server computer in a locked area and protect its Windows login with a password.
3. Turn on disk encryption on the server (BitLocker on Windows, FileVault on Mac).
4. Copy the `backups` folder off the computer every week and keep the copy secure (it contains patient data).
5. Don't expose port 8080 to the internet. If remote access is needed, use a VPN or put the system behind HTTPS and set `COOKIE_SECURE=true`.
6. Inform patients how their data is used and get consent where required.

## Reporting a problem

Please report security problems privately through [GitHub security advisories](https://github.com/athanassiosfaraj/clinic-emr/security/advisories/new), not in a public issue.
