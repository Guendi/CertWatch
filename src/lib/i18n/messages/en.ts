/**
 * Singular and plural form, selected through `Intl.PluralRules` with the parameter `count`.
 * `{name}` in a text is replaced by the parameter of the same name.
 */
export interface PluralMessage {
  one: string;
  other: string;
}

export type Message = string | PluralMessage;

/**
 * English texts – the reference for all keys. Every other language must provide each key as
 * well; TypeScript enforces this through `Messages`.
 */
export const en = {
  // General
  "common.cancel": "Cancel",
  "common.close": "Close",
  "common.saving": "Saving …",
  "common.deleting": "Deleting …",
  "common.loading": "Loading …",
  "common.refresh": "Refresh",
  "common.save": "Save",
  "common.domainCount": { one: "{count} domain", other: "{count} domains" },

  // Input validation
  "validation.invalid": "Invalid input.",
  "validation.tooLong": "At most {max} characters allowed.",
  "validation.controlCharacters": "Control characters such as line breaks or tabs are not allowed.",
  "validation.checkFields": "Please check the highlighted fields.",

  // Document and language
  "meta.title": "CertWatch · Certificates at a glance",
  "meta.description": "Your domains and TLS certificates at a glance.",
  "locale.label": "Language",

  // Pages
  "page.overview": "Overview",
  "page.domains": "My domains",
  "page.scheduler": "Scheduler",
  "page.mail": "Email",
  "page.logs": "Logs",
  "page.settings": "Settings",
  "page.users": "Users",
  "page.permissionGroups": "Permission groups",
  "page.account": "My account",
  "page.overview.description": "Certificates, logs, email delivery and scheduler at a glance.",
  "page.mail.description": "Configure email delivery, expiry warnings and reports.",
  "page.logs.description": "Activity, check results and errors with time, source and user.",
  "page.settings.description":
    "Manage backups, domain groups and internal certificate target exceptions.",
  "page.scheduler.description": "Schedule automatic certificate checks.",
  "page.users.description": "Create users and assign roles and groups.",
  "page.permissionGroups.description":
    "Create groups of permissions. Users receive their rights through their group.",
  "page.account.description":
    "Change the profile picture, email address and password of your account.",

  // Page frame
  "layout.mobileNavigation": "Mobile navigation",
  "layout.monitor": "Certificate monitor",
  "layout.homeLink": "CertWatch home",
  "layout.help": "Help & information",
  "layout.cockpit": "Your certificate cockpit",
  "layout.cockpitLine1": "One place for all domains.",
  "layout.cockpitLine2": "One glance for more security.",
  "layout.footer": "Stay on top of things – securely.",
  "layout.pageLoading": "Loading page …",

  // Help
  "help.title": "How CertWatch works",
  "help.storage":
    "Domains and check results are stored in your local SQLite database. A check runs when a domain is added or via “Check all”.",
  "help.colors":
    "Green means valid for more than 30 days. Orange indicates a shorter remaining validity. Expired or untrusted certificates need attention.",
  "help.scheduler":
    "Automatic background checks can be enabled in the menu under “Scheduler”. The scheduler starts together with “npm run dev” or “npm start”. Page views do not trigger checks. Under “Email” you can configure warnings and send a report.",
  "help.confirm": "Got it",

  // Error pages
  "errorPage.title": "The overview is currently unavailable",
  "errorPage.text":
    "Please check whether the database has been set up. To do so, run {command} in the project folder.",
  "errorPage.retry": "Try again",
  "notFound.eyebrow": "ERROR 404",
  "notFound.title": "Page not found",
  "notFound.text": "Sorry, this page does not exist or has been moved.",
  "notFound.home": "Back to home",

  // Domain list header
  "dashboard.eyebrow": "YOUR SECURITY OVERVIEW",
  "dashboard.title": "Certificates at a glance",
  "dashboard.subtitle": "All domains. All certificates. No surprises.",
  "dashboard.addDomain": "Add domain",
  "dashboard.noticeTitle": "Small check. Peace of mind.",
  "dashboard.noticeText":
    "Check your certificates regularly. From 30 days of remaining validity, we automatically flag a domain as expiring soon.",

  // Key figures
  "stats.certificates": "Certificate overview",
  "stats.system": "System status",
  "stats.total.title": "Total domains",
  "stats.total.caption": "Managed in one place",
  "stats.valid.title": "Valid certificates",
  "stats.valid.caption": "Valid for more than 30 days",
  "stats.soon.title": "Expiring soon",
  "stats.soon.caption": "Within the next 30 days",
  "stats.action.title": "Action required",
  "stats.action.caption": "{expired} expired · {error} not checkable",
  "stats.logs.caption": "{errors} of them errors",
  "stats.mail.title": "Email delivery",
  "stats.mail.configured": "Configured",
  "stats.mail.notConfigured": "Not configured",
  "stats.mail.configuredCaption": "Warnings will be delivered",
  "stats.mail.notConfiguredCaption": "No warnings without setup",
  "stats.scheduler.title": "Next scheduler run",
  "stats.scheduler.caption": "Last: {time}",

  // Certificate status and check source
  "status.valid": "Valid",
  "status.soon": "Expiring soon",
  "status.expired": "Expired",
  "status.error": "Check failed",
  "source.manual": "Manual",
  "source.scheduler": "Scheduler",
  "source.system": "System",
  "source.unknown": "Unknown source",

  // Domain list
  "domains.title": "Your domains",
  "domains.subtitle": "Manage your domains and keep an eye on their TLS certificates.",
  "domains.checkAll": "Check all",
  "domains.visibleCount": "{visible} of {total} domains",
  "domains.lastCheckNone": "Ready for your first check",
  "domains.lastCheck": "Last checked: {date}, {time} · {source}",
  "domains.filterGroup": "Filter domains by status",
  "domains.filter.all": "All domains",
  "domains.filter.valid": "Valid",
  "domains.filter.soon": "Expiring soon",
  "domains.filter.expired": "Expired",
  "domains.filter.error": "Errors",
  "domains.searchLabel": "Search domains",
  "domains.searchPlaceholder": "Search domain …",
  "domains.listLabel": "Domain list",
  "domains.column.domain": "DOMAIN",
  "domains.column.status": "STATUS",
  "domains.column.issuer": "ISSUER",
  "domains.column.validUntil": "VALID UNTIL",
  "domains.column.remaining": "REMAINING",
  "domains.column.actions": "Actions",
  "domains.noGroup": "No group",
  "domains.checkedAt": "Checked on {date} · {source}",
  "domains.notChecked": "Not checked yet",
  "domains.edit": "Edit {hostname}",
  "domains.editTitle": "Edit domain",
  "domains.recheck": "Check {hostname} again",
  "domains.recheckTitle": "Check again",
  "domains.delete": "Delete {hostname}",
  "domains.deleteTitle": "Delete domain",
  "domains.remainingDays": { one: "{count} day", other: "{count} days" },
  "domains.expiresToday": "Today",
  "domains.emptyFilteredTitle": "No matching domains",
  "domains.emptyFilteredText": "Adjust the search or the status filter.",
  "domains.emptyTitle": "Your first domain is waiting",
  "domains.emptyText":
    "Add a domain. We check its certificate and show you how long it remains valid.",
  "domains.emptyAction": "Add first domain",
  "domains.checkedOne": "{hostname} has been checked.",
  "domains.checkedOneFailed":
    "{hostname} has been checked: there is a problem with the certificate. Details are in the list.",
  "domains.checkedAll": {
    one: "{count} domain has been checked.",
    other: "{count} domains have been checked.",
  },
  "domains.checkedAllFailed": {
    one: "All {total} domains have been checked, {count} of them has a problem. Details are in the list.",
    other:
      "All {total} domains have been checked, {count} of them have a problem. Details are in the list.",
  },
  "domains.actionFailed": "The action could not be completed. Please try again.",

  // Domain form
  "domainForm.addTitle": "Add domain",
  "domainForm.addDescription":
    "We check your domain's TLS certificate. If no port is provided, we use port 443.",
  "domainForm.addHint": "You can also enter a port or paste a full URL.",
  "domainForm.addSubmit": "Add domain",
  "domainForm.addPending": "Checking domain …",
  "domainForm.editTitle": "Edit domain",
  "domainForm.editDescription": "Assign your domain to a server group.",
  "domainForm.editHint": "The group assignment can be changed at any time.",
  "domainForm.editSubmit": "Save changes",
  "domainForm.hostname": "Domain name",
  "domainForm.hostnamePlaceholder": "e.g. example.com or example.com:4432",
  "domainForm.group": "Group / server",
  "domainForm.newGroup": "Add new group",
  "domainForm.cancelNewGroup": "Cancel new group",
  "domainForm.saveFailed": "Saving failed. Please try again.",
  "domainForm.added": "{hostname} has been added.",
  "domainForm.updated": "{hostname} has been updated.",

  // Remove domain
  "deleteDomain.title": "Remove domain?",
  "deleteDomain.description":
    "{hostname} will be removed from your list together with all stored check results.",
  "deleteDomain.confirm": "Remove domain",
  "deleteDomain.pending": "Removing …",
  "deleteDomain.removed": "{hostname} has been removed.",
  "deleteDomain.failed": "The domain could not be removed. Please try again.",

  // Domains – server messages
  "domain.duplicate": "This domain is already in your list.",
  "domain.checkIncomplete": "The domain was saved, but the check could not be completed.",
  "domain.saveFailed": "The domain could not be saved.",
  "domain.groupSaveFailed": "The group could not be saved.",
  "domain.invalid": "Please enter a valid domain.",
  "domain.notPublic": "Please enter a public domain with an optional port.",
  "certificate.privateAddress": "Only publicly reachable domains can be checked.",
  "certificate.addressNotAllowed":
    "The target is neither public nor allowed for this hostname, port and these IP addresses.",
  "certificate.invalidAllowlist": "The internal certificate target configuration is invalid.",

  // Internal TLS exceptions managed in the interface
  "allowlist.title": "Internal targets",
  "allowlist.description":
    "Allow individual internal certificate targets and mail servers. Changes apply to new connections without a restart.",
  "allowlist.accessHint":
    "These exceptions allow network access to internal services. Only trusted people should have access to these settings.",
  "allowlist.empty": "No internal targets allowed. Only public targets will be checked.",
  "allowlist.add": "Allow target",
  "allowlist.addTitle": "Allow internal target",
  "allowlist.editTitle": "Edit internal exception",
  "allowlist.formHint":
    "Enter a domain without a URL or port. Leave the port blank for 443. Separate fixed private IP addresses with commas; no subnets or wildcards.",
  "allowlist.hostname": "Domain name",
  "allowlist.port": "Port (optional, default 443)",
  "allowlist.addresses": "Internal IP addresses",
  "allowlist.save": "Save exception",
  "allowlist.saved": "Internal exception saved. It applies to new checks without a restart.",
  "allowlist.removed": "Internal exception removed.",
  "allowlist.saveFailed": "The internal exception could not be saved.",
  "allowlist.duplicate": "An exception already exists for this domain and port.",
  "allowlist.invalidHostname": "Please enter a domain name without a URL, port or credentials.",
  "allowlist.invalidPort":
    "Please enter an integer port from 1 to 65535, or leave the field blank.",
  "allowlist.invalidAddresses":
    "Please enter fixed private IP addresses (64 maximum). Loopback, link-local, public IPs and subnets are not allowed.",
  "allowlist.editLabel": "Edit exception for {target}",
  "allowlist.deleteLabel": "Remove exception for {target}",
  "allowlist.deleteTitle": "Remove internal exception?",
  "allowlist.deleteDescription":
    "New checks of {target} will no longer be allowed to access its previously permitted private IPs. The domain remains in your list.",
  "allowlist.remove": "Remove exception",
  "certificate.timeout": "The TLS connection timed out.",
  "certificate.invalid": "No valid certificate received.",
  "certificate.untrusted": "Certificate not trusted",
  "certificate.checkFailed": "The certificate could not be checked.",
  "certificate.unknownIssuer": "Unknown",

  // Groups
  "groups.title": "Groups",
  "groups.new": "New group",
  "groups.empty": "No groups yet. Groups help you organize domains by server or customer.",
  "groups.renameLabel": "Rename {name}",
  "groups.deleteLabel": "Delete {name}",
  "groups.createTitle": "New group",
  "groups.createDescription": "The group can then be selected when adding or editing a domain.",
  "groups.createSubmit": "Create",
  "groups.renameTitle": "Rename group",
  "groups.renameDescription": "All domains of this group remain assigned to it.",
  "groups.renameSubmit": "Rename",
  "groups.nameLabel": "Group name",
  "groups.namePlaceholder": "e.g. Web servers",
  "deleteGroup.title": "Delete group?",
  "deleteGroup.description": "{name} will be deleted. {assigned}",
  "deleteGroup.confirm": "Delete group",
  "deleteGroup.target": "Assigned domains",
  "deleteGroup.keep": "Keep without a group",
  "deleteGroup.moveTo": "Move to “{name}”",
  "deleteGroup.moveToNew": "Move to a new group …",
  "deleteGroup.noDomains": "No domains are assigned to this group.",
  "deleteGroup.assigned": {
    one: "One domain is assigned to this group; the domain itself is kept.",
    other: "{count} domains are assigned to this group; the domains themselves are kept.",
  },

  // Groups – server messages
  "group.exists": "The group “{name}” already exists.",
  "group.created": "The group “{name}” has been created.",
  "group.unchanged": "The group name is unchanged.",
  "group.missing": "The group no longer exists.",
  "group.renamed": "The group has been renamed to “{name}”.",
  "group.sameTarget": "The target group must differ from the deleted one.",
  "group.deletedMoved": {
    one: "The group “{name}” has been deleted; {count} domain moved to “{target}”.",
    other: "The group “{name}” has been deleted; {count} domains moved to “{target}”.",
  },
  "group.deletedUngrouped": {
    one: "The group “{name}” has been deleted; {count} domain kept without a group.",
    other: "The group “{name}” has been deleted; {count} domains kept without a group.",
  },
  "group.nameRequired": "Please enter a group name.",
  "group.nameTooLong": "The group name may contain at most {max} characters.",
  "group.saveFailed": "The group could not be saved.",

  // Settings tabs
  "settingsTabs.backup": "Import / export",

  // Backup
  "backup.title": "Back up and restore configuration",
  "backup.intro":
    "The export contains all domains, groups, scheduler and email settings. SMTP password, client secrets and refresh tokens remain encrypted and require the same secret key on the target system.",
  "backup.export": "Export JSON",
  "backup.import": "Import JSON",
  "backup.importing": "Importing …",
  "backup.importNote":
    "Importing completely replaces existing domains and settings. Logs and certificate check results are not imported; they are created again with the next check.",
  "backup.progress": "Importing backup …",
  "backup.dialogTitle": "Import backup?",
  "backup.dialogDescription":
    "All existing domains and settings will be replaced by the contents of the backup. Logs and check results are kept.",
  "backup.confirm": "Import",
  "backup.confirmWithoutSecrets": "Import without credentials",
  "backup.unreadableSecrets":
    "The credentials (SMTP password, client secrets, tokens) cannot be imported: the SETTINGS_ENCRYPTION_KEY does not match, the file was modified, or it comes from an older version. Existing credentials are kept; if the SMTP host or user differs, the SMTP password must be entered again.",

  // Backup – server messages
  "backup.tooLarge": "The backup file may be at most 5 MB.",
  "backup.invalidJson": "The file does not contain valid JSON.",
  "backup.invalidFormat": "Invalid backup format.",
  "backup.unsupportedVersion": "This backup version is not supported.",
  "backup.missingData": "Domains or settings are missing from the backup.",
  "backup.invalidSettings": "The backup contains invalid settings.",
  "backup.invalidGroup": "The backup contains an invalid group name.",
  "backup.duplicateDomain": "The backup contains the domain “{hostname}” more than once.",
  "backup.invalidDomain": "The backup contains an invalid domain name.",
  "backup.invalidDomainValue": "The backup contains an invalid domain name: “{value}”.",
  "backup.invalid": "Invalid backup: {reason}",
  "backup.secretsMismatch":
    "The credentials (SMTP password, client secrets, tokens) cannot be read: the key does not match, the file was modified, or it comes from an older version.",
  "backup.imported": {
    one: "{count} domain and all settings have been imported.",
    other: "{count} domains and all settings have been imported.",
  },
  "backup.secretsKept":
    "The existing credentials have been kept; if the SMTP host or user differs, please enter the SMTP password again.",
  "backup.mailServerKept":
    "Mail server, sender and connected accounts stay unchanged; only administrators can import them.",
  "backup.importFailed": "Import failed: {reason}",
  "backup.exportFailed": "Export failed: {reason}",

  // Logs
  "logs.manage": "Manage logs",
  "logs.retentionLabel": "Delete automatically after days",
  "logs.retentionSaving": "Saving …",
  "logs.retentionHint":
    "0 = keep indefinitely. The running worker deletes older entries at the next hourly cleanup at the latest, even if certificate checks are disabled.",
  "logs.delete": "Delete",
  "logs.deleteAll": "Delete all logs",
  "logs.deleteOneTitle": "Delete log entry?",
  "logs.deleteAllTitle": "Delete all logs?",
  "logs.deleteOneText": "This log entry will be permanently deleted.",
  "logs.deleteAllText":
    "All logs will be permanently deleted, including entries outside the current filter. The deletion itself is logged.",
  "logs.irreversible": "This action cannot be undone.",
  "logs.deleteConfirm": "Delete permanently",
  "logs.deleteFailedRetry": "Logs could not be deleted. Please try again.",
  "logs.search": "Search",
  "logs.searchPlaceholder": "Domain, user, IP or message",
  "logs.level": "Entries",
  "logs.levelAll": "All",
  "logs.levelError": "Errors only",
  "logs.source": "Source",
  "logs.sourceAll": "All sources",
  "logs.filter": "Filter",
  "logs.summary": {
    one: "{count} entry · Time zone {timeZone}",
    other: "{count} entries · Time zone {timeZone}",
  },
  "logs.pages": "Log pages",
  "logs.previous": "Previous",
  "logs.next": "Next",
  "logs.column.time": "Time",
  "logs.column.status": "Status / source",
  "logs.column.target": "Domain / User",
  "logs.column.event": "Event",
  "logs.column.action": "Action",
  "logs.empty": "No log entries found.",
  "logs.levelErrorBadge": "Error",
  "logs.levelInfoBadge": "Info",
  "logs.ipUnavailable": "User not available",
  "logs.loadFailedRetry": "Logs could not be loaded. Please try again.",

  // Logs – server messages
  "logs.retentionInvalid": "Please enter 0 to 3650 whole days.",
  "logs.retentionSaveFailed": "Saving failed. Please enter 0 to 3650 whole days.",
  "logs.retentionSaved": "Retention period saved.",
  "logs.invalidEntry": "Invalid log entry.",
  "logs.deleted": { one: "{count} log entry deleted.", other: "{count} log entries deleted." },
  "logs.deleteFailed": "Logs could not be deleted.",
  "logs.loadFailed": "Logs could not be loaded.",

  // Scheduler
  "scheduler.none": "None yet",
  "scheduler.disabled": "Disabled",
  "scheduler.planning": "Being scheduled by the scheduler",
  "scheduler.reachable": "Scheduler reachable",
  "scheduler.unreachable": "Scheduler not reachable",
  "scheduler.unreachableHint":
    "No recent worker report. Restart the application with {dev} or {start}. When running separately: {worker}.",
  "scheduler.lastHeartbeat": "Last worker report: {time}",
  "scheduler.nextRun": "Next scheduled run: {time}",
  "scheduler.lastRun": "Last scheduler run: {time}",
  "scheduler.explanation":
    "The worker checks at the configured local time, regardless of open pages. If the warning threshold is undercut, an email is sent. The status is loaded when the page is opened or via “Refresh”.",
  "schedule.frequency": "Repeat",
  "schedule.daily": "Daily",
  "schedule.weekly": "Weekly",
  "schedule.weekday": "Weekday",
  "schedule.time": "Time",
  "schedule.timezone": "Time zone",
  "schedule.enabled": "Enable background checks",
  "weekday.0": "Sunday",
  "weekday.1": "Monday",
  "weekday.2": "Tuesday",
  "weekday.3": "Wednesday",
  "weekday.4": "Thursday",
  "weekday.5": "Friday",
  "weekday.6": "Saturday",

  // Schedule – server messages
  "schedule.invalid": "Please select a valid schedule with a time and weekday.",
  "schedule.invalidTimezone": "Please select a valid time zone.",
  "schedule.invalidTime": "Please enter a time in the format HH:MM.",
  "schedule.noNextRun": "The next check could not be calculated.",

  // Settings forms
  "settings.mailTitle": "Email delivery & warnings",
  "settings.schedulerTitle": "Check schedule",
  "settings.submit": "Save settings",
  "settings.savingProgress": "Saving settings …",
  "settings.actionFailed": "The action could not be completed.",
  "settings.secretUnchanged": "{label} (empty = unchanged)",
  "report.hint": "The report contains all stored domains and expiry dates.",
  "report.hintDirty": "Please save your changes before sending the report.",
  "report.hintSaved": "The saved email settings are used.",
  "report.send": "Send email report",
  "report.sending": "Sending report …",
  "report.progress": "Sending email report …",
  "mail.provider": "Delivery method",
  "mail.provider.smtp": "SMTP (username and password / app password)",
  "mail.provider.google": "Google / Gmail (OAuth2, Gmail API)",
  "mail.provider.microsoft": "Microsoft / Outlook.com (OAuth2, Graph API)",
  "mail.sender": "Sender",
  "mail.senderOptional": "Sender (empty = connected account)",
  "mail.recipient": "Recipient",
  "mail.serverAdminOnly":
    "Mail server, sender and connected accounts are managed by administrators.",
  "mail.warningDays": "Email warning below … days",
  "mail.warningDaysHint":
    "Only scheduled checks send warnings. Enable them in the menu under “Scheduler”.",
  "smtp.outlookHint":
    "Outlook.com no longer accepts SMTP with a password, not even an app password. Please choose the delivery method “{provider}”.",
  "smtp.host": "SMTP host",
  "smtp.port": "SMTP port",
  "smtp.user": "SMTP user",
  "smtp.password": "SMTP password",
  "smtp.clearPassword": "Remove stored password",
  "smtp.secure": "Direct TLS (usually port 465; otherwise STARTTLS)",
  "google.hint":
    "In the Google Cloud Console, enable the Gmail API, create an OAuth client of type “Web application” and enter the redirect URI below. Only the permission to send (gmail.send) is requested. Apps in “Testing” status lose the sign-in after seven days; for permanent operation, set the app to “In production”.",
  "google.clientId": "Google client ID",
  "google.clientSecret": "Google client secret",
  "google.clearSecret": "Remove stored Google secret",
  "microsoft.hint":
    "Register an app in Microsoft Entra ID (for Outlook.com: allow “Personal Microsoft accounts”), add the delegated permission Mail.Send and enter the redirect URI below as platform “Web”. Tenant “consumers” for Outlook.com, “common” or the tenant ID for Microsoft 365.",
  "microsoft.tenantId": "Microsoft tenant ID",
  "microsoft.clientId": "Microsoft client ID (application ID)",
  "microsoft.clientSecret": "Microsoft client secret",
  "microsoft.clearSecret": "Remove stored Microsoft secret",
  "microsoft.secretExpiresAt": "Client secret expires on",
  "consent.connectedAs": "Connected as {account}.",
  "consent.connected": "Connected.",
  "consent.notConnected": "No account connected yet.",
  "consent.connect": "Connect account",
  "consent.reconnect": "Reconnect account",
  "consent.saveFirst": "To connect, first save the delivery method, client ID and client secret.",
  "consent.redirectUri": "Redirect URI for the app registration: {uri}",
  "consent.disconnect": "Disconnect account",
  "secretExpiry.expired":
    "The client secret expired on {date}. Email delivery will only work again after it has been renewed.",
  "secretExpiry.remaining": {
    one: "The client secret expires on {date} (in {count} day).",
    other: "The client secret expires on {date} (in {count} days).",
  },
  "secretExpiry.download": "Download calendar entry",
  "secretExpiry.saveFirst": "Please save first; the calendar entry uses the saved date.",
  "secretExpiry.info":
    "The .ics file reminds you {days} days before expiry and can be imported into Outlook, Google Calendar or Apple Calendar. In addition, from {days} days before expiry, scheduled checks send a warning email to the recipient at most once a week.",
  "secretExpiry.missing": "No expiry date is stored for the Microsoft client secret.",

  // OAuth feedback on the mail page
  "oauth.status.connected": "Account connected. Send an email report to test it.",
  "oauth.status.denied": "Sign-in cancelled or access denied.",
  "oauth.status.expired": "Sign-in expired or invalid. Please choose “Connect account” again.",
  "oauth.status.notConfigured":
    "Please save the delivery method, client ID and client secret first.",
  "oauth.status.failed": "The account could not be connected. Details are available under Logs.",

  // Settings – server messages
  "settings.unknownSection": "Unknown settings section.",
  "settings.saveFailed": "Settings could not be saved: {reason}",
  "settings.saved": "Settings saved.",
  "settings.secretTooLong": "A secret is too long.",
  "settings.invalidExpiry": "Please enter a valid expiry date for the client secret.",
  "settings.unknownProvider": "Unknown delivery method.",
  "settings.port587Tls":
    "Port 587 requires STARTTLS. Please disable direct TLS (or use port 465 for direct TLS).",
  "settings.invalidSmtpPort": "Please enter a port between 1 and 65535.",
  "settings.invalidWarningDays": "Please enter 1 to 3650 whole days.",
  "settings.invalidSender": "Please enter a valid sender address.",
  "settings.invalidRecipient": "Please enter a valid recipient address.",
  "settings.invalidSmtpHost": "Please enter an SMTP host without spaces or slashes.",
  "settings.smtpFieldRequired":
    "Required for SMTP delivery as soon as host, sender or recipient is filled in.",
  "settings.smtpPasswordAgain":
    "The SMTP host or user has changed. Please enter the password again or remove the stored password.",
  "settings.invalidClientId": "Please enter a valid client ID (letters, digits, . _ -).",
  "settings.invalidTenantId": "Please enter a valid tenant ID (letters, digits, . -).",
  "settings.credentialRequired": "Required for this delivery method.",
  "report.sent":
    "Email report sent to {recipient}: accepted by the mail provider. If it does not arrive, please check the spam folder and the mail server delivery.",
  "report.failed": "Sending the email failed.",
  "report.settingsMissing": "Please save the email settings first.",

  // Encryption
  "crypto.keyMissing": "SETTINGS_ENCRYPTION_KEY is not configured.",
  "crypto.keyLength":
    "SETTINGS_ENCRYPTION_KEY must be 32 bytes long (64 hexadecimal characters or Base64).",
  "crypto.invalidFormat": "The stored secret has an invalid format.",
  "crypto.decryptFailed": "The stored secret cannot be decrypted with SETTINGS_ENCRYPTION_KEY.",

  // Sending mail
  "mailError.unknownProvider": "Unknown delivery method. Please check and save the email settings.",
  "mailError.smtpMissing": "Please configure SMTP, sender and recipient first.",
  "mailError.smtpPort587":
    "SMTP configuration: port 587 requires STARTTLS. Please disable direct TLS in the email settings and save.",
  "mailError.googleMissing": "Please connect a Google account and configure a recipient first.",
  "mailError.microsoftMissing":
    "Please connect a Microsoft account and configure a recipient first.",
  "mailError.apiUnreachable": "{vendor} is not reachable. Check network, proxy and firewall.",
  "mailError.api401": "{vendor} rejected the sign-in{detail}. Please reconnect the account.",
  "mailError.api403":
    "{vendor} refused to send{detail}. Check the Mail.Send/gmail.send permission, admin consent, enabled API and sender permission.",
  "mailError.api404":
    "{vendor} could not find the sender mailbox{detail}. Check the sender address.",
  "mailError.api429": "{vendor} reached its sending limit{detail}. Please try again later.",
  "mailError.api400":
    "{vendor} rejected the message{detail}. Check the sender and recipient addresses.",
  "mailError.apiOther": "The email could not be sent via {vendor}{detail}.",
  "mailError.smtpOutlook":
    "Outlook.com rejected the SMTP sign-in. Outlook.com requires OAuth2; an app password does not help either. Please use the delivery method “Microsoft / Outlook.com (OAuth2, Graph API)”.",
  "mailError.smtpAuth":
    "SMTP sign-in failed. Check the username, password and, if applicable, the app password.",
  "mailError.smtpTimeout":
    "Timeout while sending the email. Check SMTP host, port, TLS setting and firewall.",
  "mailError.smtpDns":
    "The SMTP host could not be resolved. Check the hostname and DNS connection.",
  "mailError.smtpConnection": "The SMTP server is not reachable. Check host, port and firewall.",
  "mailError.smtpTls": "SMTP connection or TLS negotiation failed. Check the port and TLS setting.",
  "mailError.smtpEnvelope":
    "The SMTP server rejected the sender or recipient. Check the addresses and sending permission.",
  "mailError.smtpMessage":
    "The SMTP server rejected the message. Check sending permission, sending limit and mail server log.",
  "mailError.smtpAddressNotAllowed":
    "The SMTP server has no public address. Internal mail servers must be allowed under Settings → Internal targets with hostname, port and IP address.",
  "mailError.smtpOther":
    "The email could not be sent. Please check the SMTP configuration and reachability.",

  // OAuth sign-in
  "oauthError.noRefreshToken":
    "The provider did not return a refresh token. Please remove the app access in the account and reconnect.",
  "oauthError.notConnected":
    "No account is connected. Please use “Connect account” in the email settings.",
  "oauthError.serverUnreachable":
    "The {vendor} sign-in server is not reachable. Check network and firewall.",
  "oauthError.invalidGrant":
    "{vendor} sign-in expired or was revoked. Please reconnect the account. With Google, tokens of apps in “Testing” status expire after seven days.",
  "oauthError.invalidClient":
    "{vendor} rejected the client ID or client secret. Check the values and the secret's expiry date.",
  "oauthError.invalidScope":
    "{vendor} rejected the requested permission. Check the permissions of the app registration.",
  "oauthError.invalidRequest":
    "{vendor} rejected the sign-in request. Check tenant, redirect URI and app registration.",
  "oauthError.failed": "{vendor} sign-in failed{detail}.",

  // General causes of errors
  "error.code": "Error code: {code}",
  "error.database": "Database access failed.",
  "error.unknown": "Unknown error.",

  // Email content (language from the setting "Email language")
  "mail.locale": "Email language",
  "settings.unknownMailLocale": "Unknown email language.",
  "reportMail.subject": "CertWatch: report of all domains",
  "reportMail.defaultTitle": "Certificate report of your domains",
  "reportMail.heading": "Domain overview",
  "reportMail.footer": "Automatically generated by CertWatch.",
  "reportMail.empty": "No domains available.",
  "reportMail.column.domain": "Domain",
  "reportMail.column.expiry": "Expiry",
  "reportMail.column.lastCheck": "Last check",
  "reportMail.column.remaining": "Remaining validity",
  "reportMail.column.status": "Status",
  "reportMail.column.group": "Group",
  "reportMail.column.error": "Error",
  "reportMail.unknown": "Unknown",
  "reportMail.expiredToday": "Expired today",
  "reportMail.expiredSince": {
    one: "Expired {count} day ago",
    other: "Expired {count} days ago",
  },
  "reportMail.status.error": "Error",
  "reportMail.status.open": "Pending",
  "warningMail.subject": "CertWatch: certificate warning for {hostnames}",
  "warningMail.schedulerTitle": "Scheduler report · Certificate warning",
  "secretMail.subject": "CertWatch: Microsoft client secret {when}",
  "secretMail.whenExpired": "expired on {date}",
  "secretMail.whenToday": "expires today",
  "secretMail.whenRemaining": {
    one: "expires in {count} day ({date})",
    other: "expires in {count} days ({date})",
  },
  "secretMail.intro":
    "The client secret of the Microsoft Entra ID app used for CertWatch email delivery {when}.",
  "secretMail.clientId": "Client ID: {id}",
  "secretMail.consequence":
    "Without renewal, email delivery fails from the expiry date onwards – including certificate warnings.",
  "secretMail.renew": "Renew:",
  "secretMail.step1":
    "1. Microsoft Entra ID > App registrations > open the app > Certificates & secrets",
  "secretMail.step2": "2. Create a new client secret and copy its value",
  "secretMail.step3": "3. Save the new secret and the new expiry date in {settings}",
  "secretMail.menuPath": "CertWatch > Email",
  "secretMail.repeat": "This reminder repeats every {days} days until a new expiry date is saved.",

  // Calendar entry (interface language at download time)
  "calendar.summary": "CertWatch: renew Microsoft client secret (expires {date})",
  "calendar.expires":
    "The client secret of the Microsoft Entra ID app used for CertWatch email delivery expires on {date}.",
  "calendar.renew":
    "Renew: Microsoft Entra ID > App registrations > open the app > Certificates & secrets > New client secret.",
  "calendar.save":
    "Then save the new secret and the new expiry date in CertWatch under Email: {url}",
  "calendar.consequence": "Without renewal, email delivery fails from the expiry date onwards.",
  "calendar.alarm": "Renew Microsoft client secret for CertWatch",

  // OAuth redirect
  "oauthError.providerChanged": "The delivery method was changed during sign-in.",

  // Sign-in
  "auth.loginTitle": "Sign in",
  "auth.loginDescription": "Sign in with your username or email address.",
  "auth.identifierLabel": "Username or email",
  "auth.usernameLabel": "Username",
  "auth.emailLabel": "Email",
  "auth.passwordLabel": "Password",
  "auth.passwordHint": "At least {min} characters.",
  "auth.passwordConfirmLabel": "Repeat password",
  "auth.passwordConfirmRequired": "Please repeat the password.",
  "auth.passwordMismatch": "The passwords do not match.",
  "auth.loginSubmit": "Sign in",
  "auth.loggingIn": "Signing in …",
  "auth.logout": "Sign out",
  "auth.identifierRequired": "Please enter your username or email.",
  "auth.usernameRequired": "Please enter a username.",
  "auth.usernameInvalid":
    "3 to 32 characters: lowercase letters, digits, dot, underscore and hyphen.",
  "auth.emailRequired": "Please enter an email address.",
  "auth.emailInvalid": "Please enter a valid email address.",
  "auth.passwordRequired": "Please enter a password.",
  "auth.passwordTooShort": "The password must be at least {min} characters long.",
  "auth.passwordTooLong": "The password must be at most {max} characters long.",
  "auth.invalidCredentials":
    "Username or password is incorrect, or the account is temporarily locked.",
  // Log only: the interface shows "auth.invalidCredentials" instead.
  "auth.accountLocked": "The account {name} is locked.",
  "auth.accountLockedNow":
    "The account {name} was locked for {minutes} minutes after {attempts} failed attempts.",
  "auth.tooManyAttempts": "Too many attempts. Please try again in {minutes} minutes.",
  "auth.loginFailed": "Sign-in failed.",
  "auth.sessionExpired": "The session has expired. Please sign in again.",
  "auth.forbidden": "You do not have permission for this.",

  // First-time setup
  "setup.title": "First-time setup",
  "setup.description":
    "Create the first administrator. You will find the required code in the server log, for example with “docker compose logs app”.",
  "setup.codeLabel": "Code from the server log",
  "setup.codeRequired": "Please enter the code from the server log.",
  "setup.codeWrong": "The code is wrong. After a restart, a new one is in the server log.",
  "setup.submit": "Create administrator",
  "setup.submitting": "Creating …",
  "setup.failed": "The first-time setup failed.",
  "setup.alreadyDone": "The first-time setup is already complete.",

  // User management
  "users.title": "Users",
  "users.new": "Create user",
  "users.createTitle": "Create user",
  "users.createDescription":
    "The account receives the selected role and the rights of the selected group. Both can be changed at any time.",
  "users.createSubmit": "Create",
  "users.accessTitle": "Change role and group",
  "users.accessDescription": "Role and group of {name}.",
  "users.editLabel": "Change role and group of {name}",
  "users.roleLabel": "Role",
  "users.groupLabel": "Group",
  "users.groupPlaceholder": "Choose a group",
  "users.noGroups": "There is no permission group yet.",
  "users.newGroup": "New group",
  "users.searchLabel": "Search users",
  "users.searchPlaceholder": "Search user …",
  "users.noSearchResult": "No matching users.",
  "users.adminAllPermissions": "Administrators can do everything.",
  "users.created": "User {name} was created.",
  "users.accessSaved": "Role and group of {name} were saved.",
  "users.saveFailed": "The user could not be saved.",
  "users.emailExists": "This email address is already in use.",
  "users.usernameExists": "This username is already taken.",
  "users.missing": "The user no longer exists.",
  "users.lockedUntil": "Locked until {time}",
  "users.unlockLabel": "Unlock {name}",
  "users.unlocked": "{name} has been unlocked.",
  "users.lockLabel": "Lock {name}",
  "users.locked": "{name} has been locked and signed out everywhere.",
  "users.lockedManually": "Locked until an administrator unlocks",
  "users.cannotLockSelf": "You cannot lock your own account.",
  "account.avatarTitle": "Profile picture",
  "account.avatarDescription":
    "The picture appears at the bottom left of the sidebar. It is cropped to a square and scaled down in your browser.",
  "account.avatarInput": "Image file for the profile picture",
  "account.avatarChoose": "Choose picture",
  "account.avatarChange": "Change picture",
  "account.avatarRemove": "Remove",
  "account.avatarSaved": "The profile picture was saved.",
  "account.avatarRemoved": "The profile picture was removed.",
  "avatar.required": "Please choose a picture.",
  "avatar.tooLarge": "The picture is too large.",
  "avatar.typeInvalid": "Please choose a JPEG, PNG or WebP picture.",
  "avatar.unreadable": "The file could not be read as a picture.",
  "account.emailTitle": "Email address",
  "account.emailDescription": "You can also sign in with this address.",
  "account.emailSubmit": "Save email",
  "account.emailSaved": "The email address has been saved.",
  "account.passwordTitle": "Change password",
  "account.passwordDescription": "All other sessions are signed out after the change.",
  "account.passwordSubmit": "Change password",
  "account.passwordSaved": "The password has been changed. Other sessions were signed out.",
  "account.currentPasswordLabel": "Current password",
  "account.currentPasswordWrong": "The current password is incorrect.",
  "account.newPasswordLabel": "New password",
  "account.saveFailed": "The change could not be saved.",
  "auth.forgotLink": "Forgot your password?",
  "passwordReset.title": "Forgot password",
  "passwordReset.description":
    "Enter your username or email address. We will send you a link to set a new password.",
  "passwordReset.submit": "Send link",
  "passwordReset.sending": "Sending …",
  "passwordReset.requested":
    "If an account exists, we have sent a link by email. It is valid for {minutes} minutes and can be used once.",
  "passwordReset.requestFailed": "The request could not be processed.",
  "passwordReset.unavailable": "Resetting by email is not set up. Please contact an administrator.",
  "passwordReset.backToLogin": "Back to sign in",
  "passwordReset.resetTitle": "Set a new password",
  "passwordReset.resetDescription":
    "Choose a new password for your account. All existing sessions will end afterwards.",
  "passwordReset.resetSubmit": "Save password",
  "passwordReset.resetFailed": "The password could not be changed.",
  "passwordReset.done": "The password has been changed. You can now sign in.",
  "passwordReset.invalidTitle": "Link no longer valid",
  "passwordReset.invalidToken": "The link is invalid, expired or has already been used.",
  "passwordReset.requestNew": "Request a new link",
  "resetMail.subject": "CertWatch: Reset your password",
  "resetMail.body":
    "Hello {username}\n\nA new password was requested for your account. Open this link to set one. It is valid for {minutes} minutes and can be used once:\n\n{link}\n\nIf you did not request this, you can ignore this email. Your password stays unchanged.",
  "users.lastAdmin": "The last administrator cannot give up the role.",
  "users.lastAdminDelete": "The last administrator cannot be deleted.",
  "users.ownAccount": "Change your own account under “My account”.",
  "users.cannotDeleteSelf": "You cannot delete your own account.",
  "users.emailTitle": "Change email address",
  "users.emailDescription": "New email address for {name}.",
  "users.emailEditLabel": "Change email address of {name}",
  "users.emailSubmit": "Save email",
  "users.emailSaved": "The email address of {name} has been changed.",
  "users.passwordTitle": "Set password",
  "users.passwordDescription": "New password for {name}. All sessions of {name} end.",
  "users.passwordEditLabel": "Set password of {name}",
  "users.passwordSubmit": "Set password",
  "users.passwordSaved": "The password of {name} has been set and their sessions have ended.",
  "users.deleteTitle": "Delete user",
  "users.deleteDescription":
    "{name} will be deleted and signed out everywhere. This cannot be undone; log entries are kept.",
  "users.deleteLabel": "Delete {name}",
  "users.deleteConfirm": "Delete user",
  "users.deleted": "User {name} has been deleted.",
  "users.roleInvalid": "Invalid role.",
  "users.groupRequired": "Please choose a group.",
  "users.groupInvalid": "This group does not exist.",
  "permission.legend": "Permissions",
  "permission.readOnly": "Read only",
  "permissionGroup.title": "Permission groups",
  "permissionGroup.new": "Create group",
  "permissionGroup.empty": "There is no group yet.",
  "permissionGroup.members": { one: "{count} user", other: "{count} users" },
  "permissionGroup.nameLabel": "Name",
  "permissionGroup.createTitle": "Create group",
  "permissionGroup.createDescription": "All users of the group receive the ticked permissions.",
  "permissionGroup.createSubmit": "Create",
  "permissionGroup.editTitle": "Edit group",
  "permissionGroup.editDescription":
    "Name and permissions of the group {name}. Changes apply immediately to all members.",
  "permissionGroup.editLabel": "Edit group {name}",
  "permissionGroup.deleteLabel": "Delete group {name}",
  "permissionGroup.deleteTitle": "Delete group?",
  "permissionGroup.deleteDescription": "The group {name} will be deleted permanently.",
  "permissionGroup.deleteConfirm": "Delete",
  "permissionGroup.created": "Group {name} was created.",
  "permissionGroup.saved": "Group {name} was saved.",
  "permissionGroup.deleted": "Group {name} was deleted.",
  "permissionGroup.saveFailed": "The group could not be saved.",
  "permissionGroup.missing": "This group no longer exists.",
  "permissionGroup.nameRequired": "Please enter a name.",
  "permissionGroup.nameTooLong": "The name may be at most {max} characters long.",
  "permissionGroup.nameExists": "A group with this name already exists.",
  "permissionGroup.permissionInvalid": "Invalid permission.",
  "permissionGroup.inUse": {
    one: "The group still has {count} user. Assign them to another group first.",
    other: "The group still has {count} users. Assign them to another group first.",
  },
  "role.admin": "Administrator",
  "role.user": "User",
  "permission.domainsManage": "Add and delete domains",
  "permission.domainsCheck": "Check certificates",
  "permission.mailConfigure": "Email recipients and reports",
  "permission.schedulerEdit": "Edit scheduler",
  "permission.logsRead": "Read logs",
  "permission.logsDelete": "Delete logs",
  "permission.systemManage": "Manage settings (backup, groups, internal targets)",

  // Controls
  "toast.dismiss": "Dismiss message",
} satisfies Record<string, Message>;

/** All translation keys. */
export type MessageKey = keyof typeof en;

/** Complete set of texts for one language. */
export type Messages = Record<MessageKey, Message>;
