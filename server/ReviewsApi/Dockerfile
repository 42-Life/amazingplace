# CONTAINER FOR THE REVIEWS AND RATINGS SERVICE
# Builds the service into an image that hosts like Render, Railway or Fly can run.
# Only needed for deploying; running locally is just `dotnet run`.
#
# Two stages are used so the published image stays small: the first has the whole .NET SDK
# (about 800MB) to compile with, and only the compiled output is copied into the second,
# which carries just the runtime needed to run it.

# STAGE 1: BUILD
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# 1a. Copy the project file and restore packages first.
#     Done before copying the code so that editing a .cs file doesn't re-download every
#     package: Docker reuses this layer whenever the .csproj hasn't changed.
COPY ReviewsApi.csproj .
RUN dotnet restore

# 1b. Copy the rest and compile in Release mode
COPY . .
RUN dotnet publish -c Release -o /app

# STAGE 2: RUN
# aspnet, not sdk: the runtime image can run the service but can't compile, which is all
# that is needed here and a fraction of the size.
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .

# The port the service listens on when the host doesn't name one of its own.
# Program.cs prefers $PORT when the host sets it.
ENV PORT=8080
EXPOSE 8080

ENTRYPOINT ["dotnet", "ReviewsApi.dll"]
