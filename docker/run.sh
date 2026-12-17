#!/bin/sh
# Starts the unmodified aws-carddemo-web jar through Spring Boot's PropertiesLauncher, so the
# x-ray jar in /opt/carddemo/xray joins the application's class path without touching the jar.
# Extra arguments are passed to the application (for example --carddemo.xray.allow-reset=true).
set -e
exec java ${JAVA_OPTS:--Xmx384m} \
  -Dloader.path=/opt/carddemo/xray \
  -cp /opt/carddemo/aws-carddemo-web.jar \
  org.springframework.boot.loader.launch.PropertiesLauncher \
  --carddemo.data.dir=/data \
  --carddemo.sample-data.load=true \
  --carddemo.xray.enabled=true \
  --carddemo.xray.upstream="${UPSTREAM_SHA}" \
  --carddemo.xray.ui-dir=/opt/carddemo/explorer \
  "$@"
