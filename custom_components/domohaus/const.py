"""Constants for DomoHaus."""

DOMAIN = "domohaus"
VERSION = "1.43.0"
PANEL_URL = "domohaus"
# The DomoHausMobile's internal name. It stays "domohausphone" everywhere inside: the stored settings
# (domohaus.settings.domohausphone and every user's own copy), the panel field of the websocket
# commands, the device settings in the browser and the markers in HA's user data all hang on it, and
# none of that is worth a migration. Only the address people see has changed (#113).
PHONE_PANEL_URL = "domohausphone"
# Where it is reached. The old address stays registered and forwards here.
PHONE_PANEL_PATH = "domohausmobile"
SECURITY_PANEL_URL = "domohaussecurity"
STATIC_URL = "/domohaus_static"
STORAGE_KEY = "domohaus.settings"
STORAGE_VERSION = 1
SIGNAL_SETTINGS_UPDATED = "domohaus_settings_updated"
