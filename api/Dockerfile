FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src

COPY src/Gaply.Api/Gaply.Api.csproj                 src/Gaply.Api/
COPY src/Gaply.Application/Gaply.Application.csproj src/Gaply.Application/
COPY src/Gaply.Domain/Gaply.Domain.csproj           src/Gaply.Domain/
COPY src/Gaply.Infra.Data/Gaply.Infra.Data.csproj   src/Gaply.Infra.Data/
COPY src/Gaply.Infra.IoC/Gaply.Infra.IoC.csproj     src/Gaply.Infra.IoC/
COPY src/Gaply.Workers/Gaply.Workers.csproj         src/Gaply.Workers/
RUN dotnet restore src/Gaply.Api/Gaply.Api.csproj

COPY src/ src/
RUN dotnet publish src/Gaply.Api/Gaply.Api.csproj \
    -c $BUILD_CONFIGURATION \
    -o /app/publish \
    /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgssapi-krb5-2 tzdata \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_HTTP_PORTS=8080
ENV TZ=America/Sao_Paulo
COPY --from=build /app/publish .
USER $APP_UID
ENTRYPOINT ["dotnet", "Gaply.Api.dll"]
