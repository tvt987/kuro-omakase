# Stage 1: Restore, build, test, and publish .NET 10 Minimal API
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY KuroOmakase.sln ./
COPY src/KuroOmakase.Domain/KuroOmakase.Domain.csproj src/KuroOmakase.Domain/
COPY src/KuroOmakase.Api/KuroOmakase.Api.csproj src/KuroOmakase.Api/
COPY tests/KuroOmakase.Api.Tests/KuroOmakase.Api.Tests.csproj tests/KuroOmakase.Api.Tests/

RUN dotnet restore KuroOmakase.sln

COPY . .
RUN dotnet test KuroOmakase.sln --configuration Release --no-restore
RUN dotnet publish src/KuroOmakase.Api/KuroOmakase.Api.csproj \
    --configuration Release \
    --no-restore \
    -o /app/publish \
    /p:UseAppHost=false

# Stage 2: Minimal non-root ASP.NET Core 10 runtime
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Production

COPY --from=build /app/publish ./

USER app
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8080/health || exit 1

ENTRYPOINT ["dotnet", "KuroOmakase.Api.dll"]
