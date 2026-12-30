FROM staticdeploy/app-server:v4.1.0

# dist est compilé par Jenkins avant la construction de l'image
COPY dist /build
