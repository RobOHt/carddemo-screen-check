# syntax=docker/dockerfile:1.7
#
# Builds Mechanical Orchard's aws-carddemo-imogen web module, unmodified, at a pinned commit, and
# runs it with AWS's sample data and the x-ray beside it.
#
# The release resolves its private libraries from file:///opt/mo-maven-cache. Here that directory
# holds the stand-ins from compat/ (a record store written from how the screens call it, an empty
# platform BOM, an empty screen-test placeholder), so Maven finds what the POM asks for and the
# upstream source is compiled exactly as published. Only the web module can be built this way; the
# batch module needs Imogen's private runtime.

ARG UPSTREAM_SHA=d4c99a6dc6efaafd069ba49ae9dd89489d043b14

FROM maven:3.9-eclipse-temurin-21 AS build
ARG UPSTREAM_SHA
WORKDIR /build

# 1. The stand-ins, tested, installed as a Maven repository at /opt/mo-maven-cache.
COPY compat/ compat/
RUN --mount=type=cache,target=/root/.m2 \
    mvn -B -q -f compat/data-representations/pom.xml install \
 && mvn -B -q -f compat/screen-test-placeholder/pom.xml package \
 && mvn -B -q install:install-file -Dfile=compat/data-representations/target/data-representations-6.6.4.jar \
        -DpomFile=compat/data-representations/pom.xml -DlocalRepositoryPath=/opt/mo-maven-cache \
 && mvn -B -q install:install-file -Dfile=compat/platform-bom/pom.xml -DpomFile=compat/platform-bom/pom.xml \
        -Dpackaging=pom -DlocalRepositoryPath=/opt/mo-maven-cache \
 && mvn -B -q install:install-file -Dfile=compat/screen-test-placeholder/target/screen-test-0.1.22.jar \
        -DpomFile=compat/screen-test-placeholder/pom.xml -DlocalRepositoryPath=/opt/mo-maven-cache

# 2. The x-ray add-on.
COPY xray/ xray/
RUN --mount=type=cache,target=/root/.m2 mvn -B -q -f xray/pom.xml package

# 3. The upstream release, exactly as published at the pinned commit.
ADD https://github.com/mechanical-orchard/aws-carddemo-imogen/archive/${UPSTREAM_SHA}.tar.gz /tmp/upstream.tar.gz
RUN mkdir upstream && tar -xzf /tmp/upstream.tar.gz --strip-components=1 -C upstream
RUN --mount=type=cache,target=/root/.m2 \
    cd upstream && mvn -B -q -U -pl aws-carddemo-web -Dmaven.test.skip=true -Djacoco.skip=true package \
 && cp aws-carddemo-web/target/aws-carddemo-web.jar /build/aws-carddemo-web.jar

# 4. The explorer, served by the instance at /__xray/ (with the recorded checks and a live view).
FROM node:22-slim AS site
WORKDIR /site
COPY site/package.json site/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY site/ ./
RUN npm run build

FROM eclipse-temurin:21-jre
ARG UPSTREAM_SHA
ENV UPSTREAM_SHA=${UPSTREAM_SHA}
WORKDIR /opt/carddemo
COPY --from=build /build/aws-carddemo-web.jar aws-carddemo-web.jar
COPY --from=build /build/xray/target/carddemo-xray-1.0.0.jar xray/carddemo-xray.jar
COPY --from=site /site/dist explorer/
COPY docker/run.sh run.sh
RUN chmod +x run.sh && mkdir -p /data
VOLUME /data
EXPOSE 8080
ENTRYPOINT ["/opt/carddemo/run.sh"]
