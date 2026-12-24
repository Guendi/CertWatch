import type { Messages } from "./en";

/** German texts; the type enforces the same keys as the English dictionary. */
export const de: Messages = {
  // General
  "common.cancel": "Abbrechen",
  "common.close": "Schließen",
  "common.saving": "Wird gespeichert …",
  "common.deleting": "Wird gelöscht …",
  "common.loading": "Wird geladen …",
  "common.refresh": "Aktualisieren",
  "common.save": "Speichern",
  "common.domainCount": { one: "{count} Domain", other: "{count} Domains" },

  // Input validation
  "validation.invalid": "Ungültige Eingabe.",
  "validation.tooLong": "Höchstens {max} Zeichen erlaubt.",
  "validation.controlCharacters":
    "Steuerzeichen wie Zeilenumbrüche oder Tabulatoren sind nicht erlaubt.",
  "validation.checkFields": "Bitte die markierten Felder prüfen.",

  // Document and language
  "meta.title": "CertWatch · Zertifikate im Blick",
  "meta.description": "Deine Domains und TLS-Zertifikate auf einen Blick.",
  "locale.label": "Sprache",

  // Pages
  "page.overview": "Übersicht",
  "page.domains": "Meine Domains",
  "page.scheduler": "Scheduler",
  "page.mail": "E-Mail",
  "page.logs": "Logs",
  "page.settings": "Einstellungen",
  "page.users": "Benutzer",
  "page.permissionGroups": "Berechtigungsgruppen",
  "page.account": "Mein Konto",
  "page.overview.description":
    "Zertifikate, Protokolle, E-Mail-Versand und Scheduler auf einen Blick.",
  "page.mail.description": "Mailversand, Ablaufwarnungen und Berichte konfigurieren.",
  "page.logs.description":
    "Aktivitäten, Prüfergebnisse und Fehler mit Zeitpunkt, Quelle und Benutzer.",
  "page.settings.description":
    "Backups, Domaingruppen und Freigaben für interne Zertifikatsziele verwalten.",
  "page.scheduler.description": "Automatische Zertifikatsprüfungen planen.",
  "page.users.description": "Benutzer anlegen sowie Rollen und Gruppen vergeben.",
  "page.permissionGroups.description":
    "Gruppen mit Berechtigungen anlegen. Benutzer erhalten ihre Rechte über die Gruppe.",
  "page.account.description": "Profilbild, E-Mail-Adresse und Passwort deines Kontos ändern.",

  // Page frame
  "layout.mobileNavigation": "Mobile Navigation",
  "layout.monitor": "Zertifikatsmonitor",
  "layout.homeLink": "CertWatch Startseite",
  "layout.help": "Hilfe & Informationen",
  "layout.cockpit": "Dein Zertifikats-Cockpit",
  "layout.cockpitLine1": "Ein Ort für alle Domains.",
  "layout.cockpitLine2": "Ein Blick für mehr Sicherheit.",
  "layout.footer": "Mit Sicherheit den Überblick behalten.",
  "layout.pageLoading": "Seite wird geladen …",

  // Help
  "help.title": "So funktioniert CertWatch",
  "help.storage":
    "Domains und Prüfergebnisse werden in deiner lokalen SQLite-Datenbank gespeichert. Eine Prüfung erfolgt beim Hinzufügen oder über „Alle prüfen“.",
  "help.colors":
    "Grün bedeutet mehr als 30 Tage gültig. Orange weist auf eine kürzere Restlaufzeit hin. Abgelaufene oder nicht vertrauenswürdige Zertifikate benötigen Aufmerksamkeit.",
  "help.scheduler":
    "Automatische Hintergrundprüfungen lassen sich im Menü unter „Scheduler“ aktivieren. Dafür startet der Scheduler mit „npm run dev“ oder „npm start“ mit. Seitenaufrufe lösen keine Prüfung aus. Unter „E-Mail“ kannst du Warnungen konfigurieren und einen Bericht versenden.",
  "help.confirm": "Verstanden",

  // Error pages
  "errorPage.title": "Die Übersicht ist gerade nicht verfügbar",
  "errorPage.text":
    "Bitte prüfe, ob die Datenbank eingerichtet ist. Starte dafür im Projektordner {command}.",
  "errorPage.retry": "Erneut versuchen",
  "notFound.eyebrow": "FEHLER 404",
  "notFound.title": "Seite nicht gefunden",
  "notFound.text": "Diese Seite gibt es leider nicht oder sie wurde verschoben.",
  "notFound.home": "Zur Startseite",

  // Domain list header
  "dashboard.eyebrow": "DEIN SICHERHEITSÜBERBLICK",
  "dashboard.title": "Zertifikate im Blick",
  "dashboard.subtitle": "Alle Domains. Alle Zertifikate. Keine Überraschungen.",
  "dashboard.addDomain": "Domain hinzufügen",
  "dashboard.noticeTitle": "Kleine Prüfung. Gutes Gefühl.",
  "dashboard.noticeText":
    "Prüfe deine Zertifikate regelmäßig. Ab 30 Tagen Restlaufzeit markieren wir eine Domain automatisch als bald ablaufend.",

  // Key figures
  "stats.certificates": "Zertifikatsübersicht",
  "stats.system": "Systemstatus",
  "stats.total.title": "Domains gesamt",
  "stats.total.caption": "An einem Ort verwaltet",
  "stats.valid.title": "Gültige Zertifikate",
  "stats.valid.caption": "Mehr als 30 Tage gültig",
  "stats.soon.title": "Laufen bald ab",
  "stats.soon.caption": "Innerhalb der nächsten 30 Tage",
  "stats.action.title": "Handlungsbedarf",
  "stats.action.caption": "{expired} abgelaufen · {error} nicht prüfbar",
  "stats.logs.caption": "{errors} davon Fehler",
  "stats.mail.title": "E-Mail-Versand",
  "stats.mail.configured": "Konfiguriert",
  "stats.mail.notConfigured": "Nicht konfiguriert",
  "stats.mail.configuredCaption": "Warnungen werden zugestellt",
  "stats.mail.notConfiguredCaption": "Ohne Einrichtung keine Warnungen",
  "stats.scheduler.title": "Nächster Scheduler-Lauf",
  "stats.scheduler.caption": "Zuletzt: {time}",

  // Certificate status and check source
  "status.valid": "Gültig",
  "status.soon": "Läuft bald ab",
  "status.expired": "Abgelaufen",
  "status.error": "Prüfung fehlgeschlagen",
  "source.manual": "Manuell",
  "source.scheduler": "Scheduler",
  "source.system": "System",
  "source.unknown": "Quelle unbekannt",

  // Domain list
  "domains.title": "Deine Domains",
  "domains.subtitle": "Verwalte deine Domains und behalte ihre TLS-Zertifikate im Auge.",
  "domains.checkAll": "Alle prüfen",
  "domains.visibleCount": "{visible} von {total} Domains",
  "domains.lastCheckNone": "Bereit für deine erste Prüfung",
  "domains.lastCheck": "Zuletzt geprüft: {date}, {time} · {source}",
  "domains.filterGroup": "Domains nach Status filtern",
  "domains.filter.all": "Alle Domains",
  "domains.filter.valid": "Gültig",
  "domains.filter.soon": "Laufen bald ab",
  "domains.filter.expired": "Abgelaufen",
  "domains.filter.error": "Fehler",
  "domains.searchLabel": "Domains durchsuchen",
  "domains.searchPlaceholder": "Domain suchen …",
  "domains.listLabel": "Domainliste",
  "domains.column.domain": "DOMAIN",
  "domains.column.status": "STATUS",
  "domains.column.issuer": "AUSSTELLER",
  "domains.column.validUntil": "GÜLTIG BIS",
  "domains.column.remaining": "RESTLAUFZEIT",
  "domains.column.actions": "Aktionen",
  "domains.noGroup": "Ohne Gruppe",
  "domains.checkedAt": "Geprüft am {date} · {source}",
  "domains.notChecked": "Noch nicht geprüft",
  "domains.edit": "{hostname} bearbeiten",
  "domains.editTitle": "Domain bearbeiten",
  "domains.recheck": "{hostname} erneut prüfen",
  "domains.recheckTitle": "Erneut prüfen",
  "domains.delete": "{hostname} löschen",
  "domains.deleteTitle": "Domain löschen",
  "domains.remainingDays": { one: "{count} Tag", other: "{count} Tage" },
  "domains.expiresToday": "Heute",
  "domains.emptyFilteredTitle": "Keine passenden Domains",
  "domains.emptyFilteredText": "Passe die Suche oder den Statusfilter an.",
  "domains.emptyTitle": "Deine erste Domain wartet schon",
  "domains.emptyText":
    "Füge eine Domain hinzu. Wir prüfen das Zertifikat und zeigen dir, wie lange es noch gültig ist.",
  "domains.emptyAction": "Erste Domain hinzufügen",
  "domains.checkedOne": "{hostname} wurde geprüft.",
  "domains.checkedOneFailed":
    "{hostname} wurde geprüft: Es gibt ein Problem mit dem Zertifikat. Details stehen in der Liste.",
  "domains.checkedAll": {
    one: "{count} Domain wurde geprüft.",
    other: "{count} Domains wurden geprüft.",
  },
  "domains.checkedAllFailed": {
    one: "Alle {total} Domains wurden geprüft, {count} davon hat ein Problem. Details stehen in der Liste.",
    other:
      "Alle {total} Domains wurden geprüft, {count} davon haben ein Problem. Details stehen in der Liste.",
  },
  "domains.actionFailed": "Die Aktion konnte nicht abgeschlossen werden. Bitte erneut versuchen.",

  // Domain form
  "domainForm.addTitle": "Domain hinzufügen",
  "domainForm.addDescription":
    "Wir prüfen das TLS-Zertifikat deiner Domain. Ohne Port verwenden wir Port 443.",
  "domainForm.addHint": "Du kannst auch einen Port oder eine vollständige URL eingeben.",
  "domainForm.addSubmit": "Domain hinzufügen",
  "domainForm.addPending": "Domain wird geprüft …",
  "domainForm.editTitle": "Domain bearbeiten",
  "domainForm.editDescription": "Ordne deine Domain einer Servergruppe zu.",
  "domainForm.editHint": "Die Gruppenzuordnung kann jederzeit geändert werden.",
  "domainForm.editSubmit": "Änderungen speichern",
  "domainForm.hostname": "Domainname",
  "domainForm.hostnamePlaceholder": "z. B. example.com oder example.com:4432",
  "domainForm.group": "Gruppe / Server",
  "domainForm.newGroup": "Neue Gruppe hinzufügen",
  "domainForm.cancelNewGroup": "Neue Gruppe abbrechen",
  "domainForm.saveFailed": "Speichern fehlgeschlagen. Bitte erneut versuchen.",
  "domainForm.added": "{hostname} wurde hinzugefügt.",
  "domainForm.updated": "{hostname} wurde aktualisiert.",

  // Remove domain
  "deleteDomain.title": "Domain entfernen?",
  "deleteDomain.description":
    "{hostname} wird mit allen gespeicherten Prüfergebnissen aus deiner Liste entfernt.",
  "deleteDomain.confirm": "Domain entfernen",
  "deleteDomain.pending": "Wird entfernt …",
  "deleteDomain.removed": "{hostname} wurde entfernt.",
  "deleteDomain.failed": "Die Domain konnte nicht entfernt werden. Bitte erneut versuchen.",

  // Domains – server messages
  "domain.duplicate": "Diese Domain ist bereits in deiner Liste.",
  "domain.checkIncomplete":
    "Die Domain wurde gespeichert, aber die Prüfung konnte nicht abgeschlossen werden.",
  "domain.saveFailed": "Domain konnte nicht gespeichert werden.",
  "domain.groupSaveFailed": "Gruppe konnte nicht gespeichert werden.",
  "domain.invalid": "Bitte eine gültige Domain eingeben.",
  "domain.notPublic": "Bitte eine öffentliche Domain mit optionalem Port eingeben.",
  "certificate.privateAddress": "Nur öffentlich erreichbare Domains können geprüft werden.",
  "certificate.addressNotAllowed":
    "Das Ziel ist weder öffentlich erreichbar noch für diesen Hostnamen, Port und diese IP-Adressen freigegeben.",
  "certificate.invalidAllowlist": "Die Konfiguration der internen Zertifikatsziele ist ungültig.",

  // Internal TLS exceptions managed in the interface
  "allowlist.title": "Interne Ziele",
  "allowlist.description":
    "Erlaube einzelne interne Zertifikatsziele und Mailserver. Änderungen gelten ohne Neustart für neue Verbindungen.",
  "allowlist.accessHint":
    "Diese Freigaben erlauben Netzwerkzugriffe auf interne Dienste. Nur vertrauenswürdige Personen dürfen Zugriff auf diese Einstellungen haben.",
  "allowlist.empty": "Keine internen Ziele freigegeben. Es werden nur öffentliche Ziele geprüft.",
  "allowlist.add": "Ziel freigeben",
  "allowlist.addTitle": "Internes Ziel freigeben",
  "allowlist.editTitle": "Interne Freigabe bearbeiten",
  "allowlist.formHint":
    "Domain ohne URL oder Port eingeben. Port leer lassen für 443. Mehrere feste private IP-Adressen mit Komma trennen; keine Subnetze oder Wildcards.",
  "allowlist.hostname": "Domainname",
  "allowlist.port": "Port (optional, Standard 443)",
  "allowlist.addresses": "Interne IP-Adressen",
  "allowlist.save": "Freigabe speichern",
  "allowlist.saved": "Interne Freigabe gespeichert. Sie gilt für neue Prüfungen ohne Neustart.",
  "allowlist.removed": "Interne Freigabe entfernt.",
  "allowlist.saveFailed": "Die interne Freigabe konnte nicht gespeichert werden.",
  "allowlist.duplicate": "Für diese Domain und diesen Port besteht bereits eine Freigabe.",
  "allowlist.invalidHostname": "Bitte einen Domainnamen ohne URL, Port oder Zugangsdaten eingeben.",
  "allowlist.invalidPort":
    "Bitte einen ganzzahligen Port von 1 bis 65535 eingeben oder das Feld leer lassen.",
  "allowlist.invalidAddresses":
    "Bitte feste private IP-Adressen eingeben (maximal 64). Loopback, Link-Local, öffentliche IPs und Subnetze sind nicht erlaubt.",
  "allowlist.editLabel": "Freigabe für {target} bearbeiten",
  "allowlist.deleteLabel": "Freigabe für {target} entfernen",
  "allowlist.deleteTitle": "Interne Freigabe entfernen?",
  "allowlist.deleteDescription":
    "Neue Prüfungen von {target} dürfen danach nicht mehr auf die bisher freigegebenen privaten IPs zugreifen. Die Domain bleibt in deiner Liste.",
  "allowlist.remove": "Freigabe entfernen",
  "certificate.timeout": "Zeitüberschreitung bei der TLS-Verbindung.",
  "certificate.invalid": "Kein gültiges Zertifikat empfangen.",
  "certificate.untrusted": "Zertifikat nicht vertrauenswürdig",
  "certificate.checkFailed": "Zertifikat konnte nicht geprüft werden.",
  "certificate.unknownIssuer": "Unbekannt",

  // Groups
  "groups.title": "Gruppen",
  "groups.new": "Neue Gruppe",
  "groups.empty":
    "Noch keine Gruppen vorhanden. Gruppen helfen, Domains nach Server oder Kunde zu ordnen.",
  "groups.renameLabel": "{name} umbenennen",
  "groups.deleteLabel": "{name} löschen",
  "groups.createTitle": "Neue Gruppe",
  "groups.createDescription":
    "Die Gruppe kann danach beim Hinzufügen oder Bearbeiten einer Domain gewählt werden.",
  "groups.createSubmit": "Anlegen",
  "groups.renameTitle": "Gruppe umbenennen",
  "groups.renameDescription": "Alle Domains dieser Gruppe bleiben ihr zugeordnet.",
  "groups.renameSubmit": "Umbenennen",
  "groups.nameLabel": "Gruppenname",
  "groups.namePlaceholder": "z. B. Webserver",
  "deleteGroup.title": "Gruppe löschen?",
  "deleteGroup.description": "{name} wird gelöscht. {assigned}",
  "deleteGroup.confirm": "Gruppe löschen",
  "deleteGroup.target": "Zugeordnete Domains",
  "deleteGroup.keep": "Ohne Gruppe weiterführen",
  "deleteGroup.moveTo": "Verschieben nach „{name}“",
  "deleteGroup.moveToNew": "In neue Gruppe verschieben …",
  "deleteGroup.noDomains": "Der Gruppe sind keine Domains zugeordnet.",
  "deleteGroup.assigned": {
    one: "Eine Domain ist dieser Gruppe zugeordnet; die Domains selbst bleiben erhalten.",
    other: "{count} Domains sind dieser Gruppe zugeordnet; die Domains selbst bleiben erhalten.",
  },

  // Groups – server messages
  "group.exists": "Die Gruppe „{name}“ existiert bereits.",
  "group.created": "Die Gruppe „{name}“ wurde angelegt.",
  "group.unchanged": "Der Gruppenname ist unverändert.",
  "group.missing": "Die Gruppe existiert nicht mehr.",
  "group.renamed": "Die Gruppe wurde in „{name}“ umbenannt.",
  "group.sameTarget": "Die Zielgruppe muss sich von der gelöschten unterscheiden.",
  "group.deletedMoved": {
    one: "Die Gruppe „{name}“ wurde gelöscht; {count} Domain nach „{target}“ verschoben.",
    other: "Die Gruppe „{name}“ wurde gelöscht; {count} Domains nach „{target}“ verschoben.",
  },
  "group.deletedUngrouped": {
    one: "Die Gruppe „{name}“ wurde gelöscht; {count} Domain ohne Gruppe weitergeführt.",
    other: "Die Gruppe „{name}“ wurde gelöscht; {count} Domains ohne Gruppe weitergeführt.",
  },
  "group.nameRequired": "Bitte einen Gruppennamen eingeben.",
  "group.nameTooLong": "Der Gruppenname darf höchstens {max} Zeichen enthalten.",
  "group.saveFailed": "Die Gruppe konnte nicht gespeichert werden.",

  // Settings tabs
  "settingsTabs.backup": "Import / Export",

  // Backup
  "backup.title": "Konfiguration sichern und wiederherstellen",
  "backup.intro":
    "Der Export enthält alle Domains, Gruppen, Scheduler- und E-Mail-Einstellungen. SMTP-Passwort, Client-Secrets und Refresh Tokens bleiben verschlüsselt und benötigen auf dem Zielsystem denselben Secret-Key.",
  "backup.export": "JSON exportieren",
  "backup.import": "JSON importieren",
  "backup.importing": "Wird importiert …",
  "backup.importNote":
    "Beim Import werden vorhandene Domains und Einstellungen vollständig ersetzt. Logs und Zertifikats-Prüfergebnisse werden nicht importiert; sie entstehen bei der nächsten Prüfung neu.",
  "backup.progress": "Backup wird importiert …",
  "backup.dialogTitle": "Backup importieren?",
  "backup.dialogDescription":
    "Alle vorhandenen Domains und Einstellungen werden durch den Inhalt des Backups ersetzt. Logs und Prüfergebnisse bleiben bestehen.",
  "backup.confirm": "Importieren",
  "backup.confirmWithoutSecrets": "Ohne Zugangsdaten importieren",
  "backup.unreadableSecrets":
    "Die Zugangsdaten (SMTP-Passwort, Client-Secrets, Tokens) können nicht übernommen werden: Der SETTINGS_ENCRYPTION_KEY passt nicht, die Datei wurde geändert oder sie stammt aus einer älteren Version. Bereits vorhandene Zugangsdaten bleiben erhalten; bei abweichendem SMTP-Host oder Benutzer muss das SMTP-Passwort neu eingegeben werden.",

  // Backup – server messages
  "backup.tooLarge": "Die Backup-Datei darf höchstens 5 MB groß sein.",
  "backup.invalidJson": "Die Datei enthält kein gültiges JSON.",
  "backup.invalidFormat": "Ungültiges Backup-Format.",
  "backup.unsupportedVersion": "Diese Backup-Version wird nicht unterstützt.",
  "backup.missingData": "Domains oder Einstellungen fehlen im Backup.",
  "backup.invalidSettings": "Das Backup enthält ungültige Einstellungen.",
  "backup.invalidGroup": "Das Backup enthält einen ungültigen Gruppennamen.",
  "backup.duplicateDomain": "Das Backup enthält die Domain „{hostname}“ mehrfach.",
  "backup.invalidDomain": "Das Backup enthält einen ungültigen Domainnamen.",
  "backup.invalidDomainValue": "Das Backup enthält einen ungültigen Domainnamen: „{value}“.",
  "backup.invalid": "Backup ungültig: {reason}",
  "backup.secretsMismatch":
    "Die Zugangsdaten (SMTP-Passwort, Client-Secrets, Tokens) können nicht gelesen werden: Der Key passt nicht, die Datei wurde geändert oder sie stammt aus einer älteren Version.",
  "backup.imported": {
    one: "{count} Domain und alle Einstellungen wurden importiert.",
    other: "{count} Domains und alle Einstellungen wurden importiert.",
  },
  "backup.secretsKept":
    "Die vorhandenen Zugangsdaten wurden beibehalten; bei abweichendem SMTP-Host oder Benutzer bitte das SMTP-Passwort neu eingeben.",
  "backup.mailServerKept":
    "Mailserver, Absender und verbundene Konten bleiben unverändert; nur Administratoren können sie importieren.",
  "backup.importFailed": "Import fehlgeschlagen: {reason}",
  "backup.exportFailed": "Export fehlgeschlagen: {reason}",

  // Logs
  "logs.manage": "Logs verwalten",
  "logs.retentionLabel": "Automatisch löschen nach Tagen",
  "logs.retentionSaving": "Speichert …",
  "logs.retentionHint":
    "0 = unbegrenzt aufbewahren. Der laufende Worker löscht ältere Einträge spätestens beim nächsten stündlichen Aufräumen, auch wenn die Zertifikatsprüfung deaktiviert ist.",
  "logs.delete": "Löschen",
  "logs.deleteAll": "Alle Logs löschen",
  "logs.deleteOneTitle": "Log-Eintrag löschen?",
  "logs.deleteAllTitle": "Alle Logs löschen?",
  "logs.deleteOneText": "Dieser Log-Eintrag wird endgültig gelöscht.",
  "logs.deleteAllText":
    "Alle Logs werden endgültig gelöscht, auch außerhalb des aktuellen Filters. Die Löschung selbst wird protokolliert.",
  "logs.irreversible": "Diese Aktion kann nicht rückgängig gemacht werden.",
  "logs.deleteConfirm": "Endgültig löschen",
  "logs.deleteFailedRetry": "Logs konnten nicht gelöscht werden. Bitte erneut versuchen.",
  "logs.search": "Suche",
  "logs.searchPlaceholder": "Domain, Benutzer, IP oder Meldung",
  "logs.level": "Einträge",
  "logs.levelAll": "Alle",
  "logs.levelError": "Nur Fehler",
  "logs.source": "Quelle",
  "logs.sourceAll": "Alle Quellen",
  "logs.filter": "Filtern",
  "logs.summary": {
    one: "{count} Eintrag · Zeitzone {timeZone}",
    other: "{count} Einträge · Zeitzone {timeZone}",
  },
  "logs.pages": "Log-Seiten",
  "logs.previous": "Zurück",
  "logs.next": "Weiter",
  "logs.column.time": "Zeitpunkt",
  "logs.column.status": "Status / Quelle",
  "logs.column.target": "Domain / Benutzer",
  "logs.column.event": "Ereignis",
  "logs.column.action": "Aktion",
  "logs.empty": "Keine Log-Einträge gefunden.",
  "logs.levelErrorBadge": "Fehler",
  "logs.levelInfoBadge": "Info",
  "logs.ipUnavailable": "Benutzer nicht verfügbar",
  "logs.loadFailedRetry": "Logs konnten nicht geladen werden. Bitte erneut versuchen.",

  // Logs – server messages
  "logs.retentionInvalid": "Bitte 0 bis 3650 ganze Tage eingeben.",
  "logs.retentionSaveFailed": "Speichern fehlgeschlagen. Bitte 0 bis 3650 ganze Tage eingeben.",
  "logs.retentionSaved": "Aufbewahrungsdauer gespeichert.",
  "logs.invalidEntry": "Ungültiger Log-Eintrag.",
  "logs.deleted": { one: "{count} Log-Eintrag gelöscht.", other: "{count} Log-Einträge gelöscht." },
  "logs.deleteFailed": "Logs konnten nicht gelöscht werden.",
  "logs.loadFailed": "Logs konnten nicht geladen werden.",

  // Scheduler
  "scheduler.none": "Noch keiner",
  "scheduler.disabled": "Deaktiviert",
  "scheduler.planning": "Wird vom Scheduler geplant",
  "scheduler.reachable": "Scheduler erreichbar",
  "scheduler.unreachable": "Scheduler nicht erreichbar",
  "scheduler.unreachableHint":
    "Keine aktuelle Worker-Meldung. Starte die Anwendung mit {dev} oder {start} neu. Bei getrenntem Betrieb: {worker}.",
  "scheduler.lastHeartbeat": "Letzte Worker-Meldung: {time}",
  "scheduler.nextRun": "Nächster geplanter Lauf: {time}",
  "scheduler.lastRun": "Letzter Scheduler-Lauf: {time}",
  "scheduler.explanation":
    "Der Worker prüft unabhängig von geöffneten Seiten zur eingestellten Ortszeit. Bei einer unterschrittenen Warnschwelle wird eine E-Mail gesendet. Der Status wird beim Öffnen der Seite oder über „Aktualisieren“ geladen.",
  "schedule.frequency": "Wiederholung",
  "schedule.daily": "Täglich",
  "schedule.weekly": "Wöchentlich",
  "schedule.weekday": "Wochentag",
  "schedule.time": "Uhrzeit",
  "schedule.timezone": "Zeitzone",
  "schedule.enabled": "Hintergrundprüfungen aktivieren",
  "weekday.0": "Sonntag",
  "weekday.1": "Montag",
  "weekday.2": "Dienstag",
  "weekday.3": "Mittwoch",
  "weekday.4": "Donnerstag",
  "weekday.5": "Freitag",
  "weekday.6": "Samstag",

  // Schedule – server messages
  "schedule.invalid": "Bitte einen gültigen Zeitplan mit Uhrzeit und Wochentag auswählen.",
  "schedule.invalidTimezone": "Bitte eine gültige Zeitzone auswählen.",
  "schedule.invalidTime": "Bitte eine Uhrzeit im Format HH:MM eingeben.",
  "schedule.noNextRun": "Der nächste Prüftermin konnte nicht berechnet werden.",

  // Settings forms
  "settings.mailTitle": "Mailversand & Warnungen",
  "settings.schedulerTitle": "Prüfzeitplan",
  "settings.submit": "Einstellungen speichern",
  "settings.savingProgress": "Einstellungen werden gespeichert …",
  "settings.actionFailed": "Die Aktion konnte nicht abgeschlossen werden.",
  "settings.secretUnchanged": "{label} (leer = unverändert)",
  "report.hint": "Der Bericht enthält alle gespeicherten Domains und Ablaufdaten.",
  "report.hintDirty": "Bitte Änderungen zuerst speichern, bevor du den Bericht sendest.",
  "report.hintSaved": "Verwendet werden die gespeicherten E-Mail-Einstellungen.",
  "report.send": "E-Mail-Bericht senden",
  "report.sending": "Bericht wird gesendet …",
  "report.progress": "E-Mail-Bericht wird gesendet …",
  "mail.provider": "Versandart",
  "mail.provider.smtp": "SMTP (Benutzer und Passwort / App-Passwort)",
  "mail.provider.google": "Google / Gmail (OAuth2, Gmail API)",
  "mail.provider.microsoft": "Microsoft / Outlook.com (OAuth2, Graph API)",
  "mail.sender": "Absender",
  "mail.senderOptional": "Absender (leer = verbundenes Konto)",
  "mail.recipient": "Empfänger",
  "mail.serverAdminOnly": "Mailserver, Absender und verbundene Konten verwalten Administratoren.",
  "mail.warningDays": "E-Mail-Warnung bei weniger als … Tagen",
  "mail.warningDaysHint":
    "Nur geplante Prüfungen verschicken Warnungen. Aktiviere sie im Menü unter „Scheduler“.",
  "smtp.outlookHint":
    "Outlook.com akzeptiert kein SMTP mit Passwort mehr, auch kein App-Passwort. Bitte die Versandart „{provider}“ wählen.",
  "smtp.host": "SMTP-Host",
  "smtp.port": "SMTP-Port",
  "smtp.user": "SMTP-Benutzer",
  "smtp.password": "SMTP-Passwort",
  "smtp.clearPassword": "Gespeichertes Passwort entfernen",
  "smtp.secure": "Direktes TLS (üblicherweise Port 465; sonst STARTTLS)",
  "google.hint":
    "In der Google Cloud Console die Gmail API aktivieren, einen OAuth-Client vom Typ „Webanwendung“ anlegen und die Redirect-URI unten eintragen. Angefordert wird nur das Recht zum Senden (gmail.send). Apps im Status „Testing“ verlieren die Anmeldung nach sieben Tagen; für den Dauerbetrieb die App auf „In production“ stellen.",
  "google.clientId": "Google Client-ID",
  "google.clientSecret": "Google Client-Secret",
  "google.clearSecret": "Gespeichertes Google-Secret entfernen",
  "microsoft.hint":
    "In Microsoft Entra ID eine App registrieren (für Outlook.com: „Persönliche Microsoft-Konten“ zulassen), die delegierte Berechtigung Mail.Send hinzufügen und die Redirect-URI unten als Plattform „Web“ eintragen. Tenant „consumers“ für Outlook.com, „common“ oder die Tenant-ID für Microsoft 365.",
  "microsoft.tenantId": "Microsoft Tenant-ID",
  "microsoft.clientId": "Microsoft Client-ID (Application-ID)",
  "microsoft.clientSecret": "Microsoft Client-Secret",
  "microsoft.clearSecret": "Gespeichertes Microsoft-Secret entfernen",
  "microsoft.secretExpiresAt": "Client-Secret läuft ab am",
  "consent.connectedAs": "Verbunden als {account}.",
  "consent.connected": "Verbunden.",
  "consent.notConnected": "Noch kein Konto verbunden.",
  "consent.connect": "Konto verbinden",
  "consent.reconnect": "Konto erneut verbinden",
  "consent.saveFirst": "Zum Verbinden zuerst Versandart, Client-ID und Client-Secret speichern.",
  "consent.redirectUri": "Redirect-URI für die App-Registrierung: {uri}",
  "consent.disconnect": "Verbundenes Konto trennen",
  "secretExpiry.expired":
    "Das Client-Secret ist seit {date} abgelaufen. Der Mailversand funktioniert erst nach dem Erneuern wieder.",
  "secretExpiry.remaining": {
    one: "Das Client-Secret läuft am {date} ab (in {count} Tag).",
    other: "Das Client-Secret läuft am {date} ab (in {count} Tagen).",
  },
  "secretExpiry.download": "Kalendereintrag herunterladen",
  "secretExpiry.saveFirst":
    "Bitte zuerst speichern; der Kalendereintrag verwendet das gespeicherte Datum.",
  "secretExpiry.info":
    "Die .ics-Datei erinnert {days} Tage vor Ablauf und lässt sich in Outlook, Google Kalender oder Apple Kalender importieren. Zusätzlich kommt ab {days} Tagen vorher bei geplanten Prüfungen höchstens wöchentlich eine Warnmail an den Empfänger.",
  "secretExpiry.missing": "Für das Microsoft-Client-Secret ist kein Ablaufdatum gespeichert.",

  // OAuth feedback on the mail page
  "oauth.status.connected": "Konto verbunden. Zum Testen einen E-Mail-Bericht senden.",
  "oauth.status.denied": "Anmeldung abgebrochen oder Zugriff verweigert.",
  "oauth.status.expired":
    "Anmeldung abgelaufen oder ungültig. Bitte erneut „Konto verbinden“ wählen.",
  "oauth.status.notConfigured": "Bitte zuerst Versandart, Client-ID und Client-Secret speichern.",
  "oauth.status.failed": "Konto konnte nicht verbunden werden. Details stehen unter Logs.",

  // Settings – server messages
  "settings.unknownSection": "Unbekannter Einstellungsbereich.",
  "settings.saveFailed": "Einstellungen konnten nicht gespeichert werden: {reason}",
  "settings.saved": "Einstellungen gespeichert.",
  "settings.secretTooLong": "Ein Secret ist zu lang.",
  "settings.invalidExpiry": "Bitte ein gültiges Ablaufdatum für das Client-Secret eingeben.",
  "settings.unknownProvider": "Unbekannte Versandart.",
  "settings.port587Tls":
    "Port 587 benötigt STARTTLS. Bitte Direktes TLS deaktivieren (oder Port 465 für direktes TLS verwenden).",
  "settings.invalidSmtpPort": "Bitte einen Port zwischen 1 und 65535 eingeben.",
  "settings.invalidWarningDays": "Bitte 1 bis 3650 ganze Tage eingeben.",
  "settings.invalidSender": "Bitte eine gültige Absenderadresse eingeben.",
  "settings.invalidRecipient": "Bitte eine gültige Empfängeradresse eingeben.",
  "settings.invalidSmtpHost": "Bitte einen SMTP-Host ohne Leerzeichen und Schrägstrich eingeben.",
  "settings.smtpFieldRequired":
    "Für den Versand per SMTP erforderlich, sobald Host, Absender oder Empfänger ausgefüllt ist.",
  "settings.smtpPasswordAgain":
    "SMTP-Host oder Benutzer wurde geändert. Bitte das Passwort erneut eingeben oder das gespeicherte Passwort entfernen.",
  "settings.invalidClientId": "Bitte eine gültige Client-ID eingeben (Buchstaben, Ziffern, . _ -).",
  "settings.invalidTenantId": "Bitte eine gültige Tenant-ID eingeben (Buchstaben, Ziffern, . -).",
  "settings.credentialRequired": "Für diese Versandart erforderlich.",
  "report.sent":
    "E-Mail-Bericht an {recipient} gesendet: vom Mailanbieter angenommen. Falls er nicht ankommt, bitte Spamordner und Mailserver-Zustellung prüfen.",
  "report.failed": "Mailversand fehlgeschlagen.",
  "report.settingsMissing": "Bitte zuerst die E-Mail-Einstellungen speichern.",

  // Encryption
  "crypto.keyMissing": "SETTINGS_ENCRYPTION_KEY ist nicht konfiguriert.",
  "crypto.keyLength":
    "SETTINGS_ENCRYPTION_KEY muss 32 Byte lang sein (64 Zeichen Hex oder Base64).",
  "crypto.invalidFormat": "Das gespeicherte Secret hat ein ungültiges Format.",
  "crypto.decryptFailed":
    "Das gespeicherte Secret kann mit SETTINGS_ENCRYPTION_KEY nicht entschlüsselt werden.",

  // Sending mail
  "mailError.unknownProvider":
    "Unbekannte Versandart. Bitte E-Mail-Einstellungen prüfen und speichern.",
  "mailError.smtpMissing": "Bitte zuerst SMTP, Absender und Empfänger konfigurieren.",
  "mailError.smtpPort587":
    "SMTP-Konfiguration: Port 587 benötigt STARTTLS. Bitte Direktes TLS in den E-Mail-Einstellungen deaktivieren und speichern.",
  "mailError.googleMissing": "Bitte zuerst Google-Konto verbinden und Empfänger konfigurieren.",
  "mailError.microsoftMissing":
    "Bitte zuerst Microsoft-Konto verbinden und Empfänger konfigurieren.",
  "mailError.apiUnreachable": "{vendor} ist nicht erreichbar. Netzwerk, Proxy und Firewall prüfen.",
  "mailError.api401":
    "{vendor} hat die Anmeldung abgelehnt{detail}. Bitte das Konto erneut verbinden.",
  "mailError.api403":
    "{vendor} hat den Versand verweigert{detail}. Berechtigung Mail.Send/gmail.send, Admin-Zustimmung, aktivierte API und Absender-Berechtigung prüfen.",
  "mailError.api404":
    "{vendor} hat das Absender-Postfach nicht gefunden{detail}. Absenderadresse prüfen.",
  "mailError.api429": "{vendor} hat das Versandlimit erreicht{detail}. Später erneut versuchen.",
  "mailError.api400":
    "{vendor} hat die Nachricht abgelehnt{detail}. Absender- und Empfängeradresse prüfen.",
  "mailError.apiOther": "E-Mail konnte nicht über {vendor} gesendet werden{detail}.",
  "mailError.smtpOutlook":
    "Outlook.com hat die SMTP-Anmeldung abgelehnt. Outlook.com benötigt OAuth2; auch ein App-Passwort hilft nicht. Bitte die Versandart „Microsoft / Outlook.com (OAuth2, Graph API)“ verwenden.",
  "mailError.smtpAuth":
    "SMTP-Anmeldung fehlgeschlagen. Benutzername, Passwort und gegebenenfalls App-Passwort prüfen.",
  "mailError.smtpTimeout":
    "Zeitüberschreitung beim Mailversand. SMTP-Host, Port, TLS-Einstellung und Firewall prüfen.",
  "mailError.smtpDns":
    "SMTP-Host konnte nicht aufgelöst werden. Hostname und DNS-Verbindung prüfen.",
  "mailError.smtpConnection": "SMTP-Server ist nicht erreichbar. Host, Port und Firewall prüfen.",
  "mailError.smtpTls":
    "SMTP-Verbindung oder TLS-Aushandlung fehlgeschlagen. Port und TLS-Einstellung prüfen.",
  "mailError.smtpEnvelope":
    "SMTP-Server hat Absender oder Empfänger abgelehnt. Adressen und Versandberechtigung prüfen.",
  "mailError.smtpMessage":
    "SMTP-Server hat die Nachricht abgelehnt. Versandberechtigung, Versandlimit und Mailserver-Protokoll prüfen.",
  "mailError.smtpAddressNotAllowed":
    "Der SMTP-Server hat keine öffentliche Adresse. Interne Mailserver müssen unter Einstellungen → Interne Ziele mit Hostname, Port und IP-Adresse freigegeben sein.",
  "mailError.smtpOther":
    "E-Mail konnte nicht gesendet werden. Bitte SMTP-Konfiguration und Erreichbarkeit prüfen.",

  // OAuth sign-in
  "oauthError.noRefreshToken":
    "Der Anbieter hat keinen Refresh Token geliefert. Bitte den App-Zugriff im Konto entfernen und erneut verbinden.",
  "oauthError.notConnected":
    "Es ist kein Konto verbunden. Bitte in den E-Mail-Einstellungen „Konto verbinden“ ausführen.",
  "oauthError.serverUnreachable":
    "Anmeldeserver von {vendor} ist nicht erreichbar. Netzwerk und Firewall prüfen.",
  "oauthError.invalidGrant":
    "{vendor}-Anmeldung abgelaufen oder widerrufen. Bitte das Konto erneut verbinden. Bei Google laufen Tokens von Apps im Status „Testing“ nach sieben Tagen ab.",
  "oauthError.invalidClient":
    "{vendor} hat Client-ID oder Client-Secret abgelehnt. Werte und Ablaufdatum des Secrets prüfen.",
  "oauthError.invalidScope":
    "{vendor} hat die angeforderte Berechtigung abgelehnt. Berechtigungen der App-Registrierung prüfen.",
  "oauthError.invalidRequest":
    "{vendor} hat die Anmeldeanfrage abgelehnt. Tenant, Redirect-URI und App-Registrierung prüfen.",
  "oauthError.failed": "{vendor}-Anmeldung fehlgeschlagen{detail}.",

  // General causes of errors
  "error.code": "Fehlercode: {code}",
  "error.database": "Datenbankzugriff fehlgeschlagen.",
  "error.unknown": "Unbekannter Fehler.",

  // Email content (language from the setting "Email language")
  "mail.locale": "Sprache der E-Mails",
  "settings.unknownMailLocale": "Unbekannte Sprache für E-Mails.",
  "reportMail.subject": "CertWatch: Bericht aller Domains",
  "reportMail.defaultTitle": "Zertifikatsbericht deiner Domains",
  "reportMail.heading": "Domain-Übersicht",
  "reportMail.footer": "Automatisch erstellt von CertWatch.",
  "reportMail.empty": "Keine Domains vorhanden.",
  "reportMail.column.domain": "Domain",
  "reportMail.column.expiry": "Ablauf",
  "reportMail.column.lastCheck": "Letzte Prüfung",
  "reportMail.column.remaining": "Restlaufzeit",
  "reportMail.column.status": "Status",
  "reportMail.column.group": "Gruppe",
  "reportMail.column.error": "Fehler",
  "reportMail.unknown": "Unbekannt",
  "reportMail.expiredToday": "Heute abgelaufen",
  "reportMail.expiredSince": {
    one: "Seit {count} Tag abgelaufen",
    other: "Seit {count} Tagen abgelaufen",
  },
  "reportMail.status.error": "Fehler",
  "reportMail.status.open": "Offen",
  "warningMail.subject": "CertWatch: Zertifikatswarnung für {hostnames}",
  "warningMail.schedulerTitle": "Scheduler-Bericht · Zertifikatswarnung",
  "secretMail.subject": "CertWatch: Microsoft-Client-Secret {when}",
  "secretMail.whenExpired": "ist seit {date} abgelaufen",
  "secretMail.whenToday": "läuft heute ab",
  "secretMail.whenRemaining": {
    one: "läuft in {count} Tag ab ({date})",
    other: "läuft in {count} Tagen ab ({date})",
  },
  "secretMail.intro":
    "Das Client-Secret der Microsoft-Entra-ID-App für den CertWatch-Mailversand {when}.",
  "secretMail.clientId": "Client-ID: {id}",
  "secretMail.consequence":
    "Ohne Erneuerung schlägt der Mailversand ab dem Ablaufdatum fehl – auch für Zertifikatswarnungen.",
  "secretMail.renew": "Erneuern:",
  "secretMail.step1":
    "1. Microsoft Entra ID > App-Registrierungen > App öffnen > Zertifikate & Geheimnisse",
  "secretMail.step2": "2. Neuer geheimer Clientschlüssel anlegen und Wert kopieren",
  "secretMail.step3": "3. In {settings} das neue Secret und das neue Ablaufdatum speichern",
  "secretMail.menuPath": "CertWatch > E-Mail",
  "secretMail.repeat":
    "Diese Erinnerung wiederholt sich alle {days} Tage, bis ein neues Ablaufdatum gespeichert ist.",

  // Calendar entry (interface language at download time)
  "calendar.summary": "CertWatch: Microsoft-Client-Secret erneuern (Ablauf {date})",
  "calendar.expires":
    "Das Client-Secret der Microsoft-Entra-ID-App für den CertWatch-Mailversand läuft am {date} ab.",
  "calendar.renew":
    "Erneuern: Microsoft Entra ID > App-Registrierungen > App öffnen > Zertifikate & Geheimnisse > Neuer geheimer Clientschlüssel.",
  "calendar.save":
    "Danach in CertWatch unter E-Mail das neue Secret und das neue Ablaufdatum speichern: {url}",
  "calendar.consequence": "Ohne Erneuerung schlägt der Mailversand ab dem Ablaufdatum fehl.",
  "calendar.alarm": "Microsoft-Client-Secret für CertWatch erneuern",

  // OAuth redirect
  "oauthError.providerChanged": "Die Versandart wurde während der Anmeldung geändert.",

  // Sign-in
  "auth.loginTitle": "Anmelden",
  "auth.loginDescription": "Melde dich mit Benutzername oder E-Mail-Adresse an.",
  "auth.identifierLabel": "Benutzername oder E-Mail",
  "auth.usernameLabel": "Benutzername",
  "auth.emailLabel": "E-Mail",
  "auth.passwordLabel": "Passwort",
  "auth.passwordHint": "Mindestens {min} Zeichen.",
  "auth.passwordConfirmLabel": "Passwort wiederholen",
  "auth.passwordConfirmRequired": "Bitte das Passwort wiederholen.",
  "auth.passwordMismatch": "Die Passwörter stimmen nicht überein.",
  "auth.loginSubmit": "Anmelden",
  "auth.loggingIn": "Wird angemeldet …",
  "auth.logout": "Abmelden",
  "auth.identifierRequired": "Bitte Benutzername oder E-Mail eingeben.",
  "auth.usernameRequired": "Bitte einen Benutzernamen eingeben.",
  "auth.usernameInvalid":
    "3 bis 32 Zeichen: Kleinbuchstaben, Ziffern, Punkt, Unterstrich und Bindestrich.",
  "auth.emailRequired": "Bitte eine E-Mail-Adresse eingeben.",
  "auth.emailInvalid": "Bitte eine gültige E-Mail-Adresse eingeben.",
  "auth.passwordRequired": "Bitte ein Passwort eingeben.",
  "auth.passwordTooShort": "Das Passwort muss mindestens {min} Zeichen lang sein.",
  "auth.passwordTooLong": "Das Passwort darf höchstens {max} Zeichen lang sein.",
  "auth.invalidCredentials":
    "Benutzername oder Passwort ist falsch, oder das Konto ist vorübergehend gesperrt.",
  // Log only: the interface shows "auth.invalidCredentials" instead.
  "auth.accountLocked": "Das Konto {name} ist gesperrt.",
  "auth.accountLockedNow":
    "Das Konto {name} wurde nach {attempts} Fehlversuchen für {minutes} Minuten gesperrt.",
  "auth.tooManyAttempts": "Zu viele Versuche. Bitte in {minutes} Minuten erneut versuchen.",
  "auth.loginFailed": "Die Anmeldung ist fehlgeschlagen.",
  "auth.sessionExpired": "Die Sitzung ist abgelaufen. Bitte melde dich neu an.",
  "auth.forbidden": "Dafür fehlt die Berechtigung.",

  // First-time setup
  "setup.title": "Ersteinrichtung",
  "setup.description":
    "Lege den ersten Administrator an. Den Code dafür findest du im Log des Servers, zum Beispiel mit „docker compose logs app“.",
  "setup.codeLabel": "Code aus dem Server-Log",
  "setup.codeRequired": "Bitte den Code aus dem Server-Log eingeben.",
  "setup.codeWrong": "Der Code ist falsch. Nach einem Neustart steht ein neuer im Server-Log.",
  "setup.submit": "Administrator anlegen",
  "setup.submitting": "Wird angelegt …",
  "setup.failed": "Die Ersteinrichtung ist fehlgeschlagen.",
  "setup.alreadyDone": "Die Ersteinrichtung ist bereits abgeschlossen.",

  // User management
  "users.title": "Benutzer",
  "users.new": "Benutzer anlegen",
  "users.createTitle": "Benutzer anlegen",
  "users.createDescription":
    "Das Konto erhält die gewählte Rolle und die Rechte der gewählten Gruppe. Beides lässt sich jederzeit ändern.",
  "users.createSubmit": "Anlegen",
  "users.accessTitle": "Rolle und Gruppe ändern",
  "users.accessDescription": "Rolle und Gruppe von {name}.",
  "users.editLabel": "Rolle und Gruppe von {name} ändern",
  "users.roleLabel": "Rolle",
  "users.groupLabel": "Gruppe",
  "users.groupPlaceholder": "Gruppe wählen",
  "users.noGroups": "Es gibt noch keine Berechtigungsgruppe.",
  "users.newGroup": "Neue Gruppe",
  "users.searchLabel": "Benutzer suchen",
  "users.searchPlaceholder": "Benutzer suchen …",
  "users.noSearchResult": "Keine passenden Benutzer.",
  "users.adminAllPermissions": "Administratoren dürfen alles.",
  "users.created": "Benutzer {name} wurde angelegt.",
  "users.accessSaved": "Rolle und Gruppe von {name} wurden gespeichert.",
  "users.saveFailed": "Der Benutzer konnte nicht gespeichert werden.",
  "users.emailExists": "Diese E-Mail-Adresse ist bereits vergeben.",
  "users.usernameExists": "Dieser Benutzername ist bereits vergeben.",
  "users.missing": "Der Benutzer existiert nicht mehr.",
  "users.lockedUntil": "Gesperrt bis {time}",
  "users.unlockLabel": "{name} entsperren",
  "users.unlocked": "{name} wurde entsperrt.",
  "users.lockLabel": "{name} sperren",
  "users.locked": "{name} wurde gesperrt und überall abgemeldet.",
  "users.lockedManually": "Gesperrt, bis ein Administrator entsperrt",
  "users.cannotLockSelf": "Das eigene Konto kann nicht gesperrt werden.",
  "account.avatarTitle": "Profilbild",
  "account.avatarDescription":
    "Das Bild erscheint unten links in der Seitenleiste. Es wird in deinem Browser quadratisch zugeschnitten und verkleinert.",
  "account.avatarInput": "Bilddatei für das Profilbild",
  "account.avatarChoose": "Bild auswählen",
  "account.avatarChange": "Bild ändern",
  "account.avatarRemove": "Entfernen",
  "account.avatarSaved": "Das Profilbild wurde gespeichert.",
  "account.avatarRemoved": "Das Profilbild wurde entfernt.",
  "avatar.required": "Bitte ein Bild auswählen.",
  "avatar.tooLarge": "Das Bild ist zu groß.",
  "avatar.typeInvalid": "Bitte ein Bild im Format JPEG, PNG oder WebP wählen.",
  "avatar.unreadable": "Die Datei konnte nicht als Bild gelesen werden.",
  "account.emailTitle": "E-Mail-Adresse",
  "account.emailDescription": "Mit dieser Adresse kannst du dich auch anmelden.",
  "account.emailSubmit": "E-Mail speichern",
  "account.emailSaved": "Die E-Mail-Adresse wurde gespeichert.",
  "account.passwordTitle": "Passwort ändern",
  "account.passwordDescription": "Nach der Änderung werden alle anderen Sitzungen abgemeldet.",
  "account.passwordSubmit": "Passwort ändern",
  "account.passwordSaved": "Das Passwort wurde geändert. Andere Sitzungen wurden abgemeldet.",
  "account.currentPasswordLabel": "Aktuelles Passwort",
  "account.currentPasswordWrong": "Das aktuelle Passwort ist nicht korrekt.",
  "account.newPasswordLabel": "Neues Passwort",
  "account.saveFailed": "Die Änderung konnte nicht gespeichert werden.",
  "auth.forgotLink": "Passwort vergessen?",
  "passwordReset.title": "Passwort vergessen",
  "passwordReset.description":
    "Gib deinen Benutzernamen oder deine E-Mail-Adresse ein. Wir senden dir einen Link, mit dem du ein neues Passwort festlegst.",
  "passwordReset.submit": "Link senden",
  "passwordReset.sending": "Wird gesendet …",
  "passwordReset.requested":
    "Falls es ein Konto dazu gibt, haben wir einen Link per E-Mail gesendet. Er ist {minutes} Minuten gültig und nur einmal verwendbar.",
  "passwordReset.requestFailed": "Die Anfrage konnte nicht verarbeitet werden.",
  "passwordReset.unavailable":
    "Das Zurücksetzen per E-Mail ist nicht eingerichtet. Bitte wende dich an einen Administrator.",
  "passwordReset.backToLogin": "Zurück zur Anmeldung",
  "passwordReset.resetTitle": "Neues Passwort festlegen",
  "passwordReset.resetDescription":
    "Wähle ein neues Passwort für dein Konto. Danach werden alle bestehenden Sitzungen beendet.",
  "passwordReset.resetSubmit": "Passwort speichern",
  "passwordReset.resetFailed": "Das Passwort konnte nicht geändert werden.",
  "passwordReset.done": "Das Passwort wurde geändert. Du kannst dich jetzt anmelden.",
  "passwordReset.invalidTitle": "Link nicht mehr gültig",
  "passwordReset.invalidToken": "Der Link ist ungültig, abgelaufen oder wurde schon verwendet.",
  "passwordReset.requestNew": "Neuen Link anfordern",
  "resetMail.subject": "CertWatch: Passwort zurücksetzen",
  "resetMail.body":
    "Hallo {username}\n\nFür dein Konto wurde ein neues Passwort angefordert. Öffne diesen Link, um eines festzulegen. Er ist {minutes} Minuten gültig und nur einmal verwendbar:\n\n{link}\n\nWenn du das nicht angefordert hast, kannst du diese Mail ignorieren. Dein Passwort bleibt dann unverändert.",
  "users.lastAdmin": "Der letzte Administrator kann seine Rolle nicht abgeben.",
  "users.lastAdminDelete": "Der letzte Administrator kann nicht gelöscht werden.",
  "users.ownAccount": "Das eigene Konto ändert man unter „Mein Konto“.",
  "users.cannotDeleteSelf": "Das eigene Konto kann nicht gelöscht werden.",
  "users.emailTitle": "E-Mail-Adresse ändern",
  "users.emailDescription": "Neue E-Mail-Adresse von {name}.",
  "users.emailEditLabel": "E-Mail-Adresse von {name} ändern",
  "users.emailSubmit": "E-Mail speichern",
  "users.emailSaved": "Die E-Mail-Adresse von {name} wurde geändert.",
  "users.passwordTitle": "Passwort setzen",
  "users.passwordDescription":
    "Neues Passwort für {name}. Alle Sitzungen von {name} werden dabei beendet.",
  "users.passwordEditLabel": "Passwort von {name} setzen",
  "users.passwordSubmit": "Passwort setzen",
  "users.passwordSaved": "Das Passwort von {name} wurde gesetzt, seine Sitzungen wurden beendet.",
  "users.deleteTitle": "Benutzer löschen",
  "users.deleteDescription":
    "{name} wird gelöscht und überall abgemeldet. Das lässt sich nicht rückgängig machen; Einträge im Log bleiben erhalten.",
  "users.deleteLabel": "{name} löschen",
  "users.deleteConfirm": "Benutzer löschen",
  "users.deleted": "Benutzer {name} wurde gelöscht.",
  "users.roleInvalid": "Ungültige Rolle.",
  "users.groupRequired": "Bitte eine Gruppe wählen.",
  "users.groupInvalid": "Diese Gruppe gibt es nicht.",
  "permission.legend": "Berechtigungen",
  "permission.readOnly": "Nur lesen",
  "permissionGroup.title": "Berechtigungsgruppen",
  "permissionGroup.new": "Gruppe anlegen",
  "permissionGroup.empty": "Es gibt noch keine Gruppe.",
  "permissionGroup.members": { one: "{count} Benutzer", other: "{count} Benutzer" },
  "permissionGroup.nameLabel": "Name",
  "permissionGroup.createTitle": "Gruppe anlegen",
  "permissionGroup.createDescription":
    "Alle Benutzer der Gruppe erhalten die angekreuzten Berechtigungen.",
  "permissionGroup.createSubmit": "Anlegen",
  "permissionGroup.editTitle": "Gruppe bearbeiten",
  "permissionGroup.editDescription":
    "Name und Berechtigungen der Gruppe {name}. Änderungen gelten sofort für alle Mitglieder.",
  "permissionGroup.editLabel": "Gruppe {name} bearbeiten",
  "permissionGroup.deleteLabel": "Gruppe {name} löschen",
  "permissionGroup.deleteTitle": "Gruppe löschen?",
  "permissionGroup.deleteDescription": "Die Gruppe {name} wird endgültig gelöscht.",
  "permissionGroup.deleteConfirm": "Löschen",
  "permissionGroup.created": "Gruppe {name} wurde angelegt.",
  "permissionGroup.saved": "Gruppe {name} wurde gespeichert.",
  "permissionGroup.deleted": "Gruppe {name} wurde gelöscht.",
  "permissionGroup.saveFailed": "Die Gruppe konnte nicht gespeichert werden.",
  "permissionGroup.missing": "Diese Gruppe gibt es nicht mehr.",
  "permissionGroup.nameRequired": "Bitte einen Namen eingeben.",
  "permissionGroup.nameTooLong": "Der Name darf höchstens {max} Zeichen lang sein.",
  "permissionGroup.nameExists": "Eine Gruppe mit diesem Namen gibt es schon.",
  "permissionGroup.permissionInvalid": "Ungültige Berechtigung.",
  "permissionGroup.inUse": {
    one: "Die Gruppe hat noch {count} Benutzer. Weise ihn zuerst einer anderen Gruppe zu.",
    other: "Die Gruppe hat noch {count} Benutzer. Weise sie zuerst einer anderen Gruppe zu.",
  },
  "role.admin": "Administrator",
  "role.user": "Benutzer",
  "permission.domainsManage": "Domains anlegen und löschen",
  "permission.domainsCheck": "Zertifikate prüfen",
  "permission.mailConfigure": "E-Mail-Empfänger und Berichte",
  "permission.schedulerEdit": "Scheduler bearbeiten",
  "permission.logsRead": "Logs lesen",
  "permission.logsDelete": "Logs löschen",
  "permission.systemManage": "Einstellungen verwalten (Backup, Gruppen, interne Ziele)",

  // Controls
  "toast.dismiss": "Meldung schließen",
};
