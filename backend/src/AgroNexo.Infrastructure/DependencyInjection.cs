using AgroNexo.Application.Common.Interfaces;
using AgroNexo.Application.Farms.Services;
using AgroNexo.Domain.Interfaces;
using AgroNexo.Infrastructure.Data;
using AgroNexo.Infrastructure.Repositories;
using AgroNexo.Infrastructure.Services;
using AgroNexo.Infrastructure.Storage;
using Google.Apis.Auth.OAuth2;
using Google.Cloud.Storage.V1;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace AgroNexo.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? configuration.GetConnectionString("PostgreSql")
            ?? configuration.GetConnectionString("AgroNexoDb")
            ?? configuration["Database:ConnectionString"];

        services.AddDbContext<AgroNexoDbContext>((serviceProvider, options) =>
        {
            if (!string.IsNullOrEmpty(connectionString))
            {
                options.UseNpgsql(connectionString, npgsqlOptions =>
                {
                    npgsqlOptions.UseNetTopologySuite();
                    npgsqlOptions.MigrationsAssembly(typeof(AgroNexoDbContext).Assembly.FullName);
                });
            }
        });

        // Register Repositories
        services.AddScoped<ITenantRepository, TenantRepository>();
        services.AddScoped<IProducerRepository, ProducerRepository>();
        services.AddScoped<IProfessionalRepository, ProfessionalRepository>();
        services.AddScoped<IMatchRepository, MatchRepository>();
        services.AddScoped<IMatchDiscoveryRepository, MatchDiscoveryRepository>();
        services.AddScoped<IFarmRepository, FarmRepository>();
        services.AddScoped<IFarmMemberRepository, FarmMemberRepository>();
        services.AddScoped<ICampaignRepository, CampaignRepository>();
        services.AddScoped<ILotRepository, LotRepository>();
        services.AddScoped<ILotTagRepository, LotTagRepository>();
        services.AddScoped<IFarmActivityRepository, FarmActivityRepository>();
        services.AddScoped<IWorkOrderShareTokenRepository, WorkOrderShareTokenRepository>();
        services.AddScoped<ITaxEntityRepository, TaxEntityRepository>();
        services.AddScoped<ITaxDeadlineRepository, TaxDeadlineRepository>();
        services.AddScoped<ITaxDocumentRepository, TaxDocumentRepository>();

        // Archivos subidos (documentos del mes): Firebase Storage si hay bucket configurado; si no, una carpeta local.
        var firebaseBucket = configuration["Storage:FirebaseBucket"];
        if (!string.IsNullOrWhiteSpace(firebaseBucket))
        {
            // La credencial va como JSON en una variable de entorno (hosting sin archivos legibles por un usuario sin
            // privilegios) o como archivo; sin ninguna de las dos, la de GOOGLE_APPLICATION_CREDENTIALS.
            var credentialsJson = configuration["Storage:CredentialsJson"];
            var credentialsPath = configuration["Storage:CredentialsPath"];
            services.AddSingleton<IFileStorage>(_ =>
            {
                var client = !string.IsNullOrWhiteSpace(credentialsJson)
                    ? StorageClient.Create(CredentialFactory
                        .FromJson<ServiceAccountCredential>(credentialsJson)
                        .ToGoogleCredential())
                    : !string.IsNullOrWhiteSpace(credentialsPath)
                        ? StorageClient.Create(CredentialFactory
                            .FromFile<ServiceAccountCredential>(credentialsPath)
                            .ToGoogleCredential())
                        : StorageClient.Create();

                return new FirebaseFileStorage(client, firebaseBucket);
            });
        }
        else
        {
            var localPath = configuration["Storage:LocalPath"]
                ?? Path.Combine(AppContext.BaseDirectory, "App_Data", "uploads");
            services.AddSingleton<IFileStorage>(_ => new LocalFileStorage(localPath));
        }

        // PDF de las órdenes de trabajo (QuestPDF)
        services.AddSingleton<IWorkOrderPdfRenderer, QuestPdfWorkOrderRenderer>();

        // Register Unit of Work
        services.AddScoped<IUnitOfWork, UnitOfWork>();

        // Ubicación de los campos (provincia, partido, localidad) con la API Georef
        services.AddHttpClient<IPlaceLookupService, GeorefPlaceLookupService>(client =>
        {
            client.BaseAddress = new Uri(configuration["Georef:BaseUrl"] ?? GeorefPlaceLookupService.DefaultBaseUrl);
            client.Timeout = TimeSpan.FromSeconds(3);
        });

        return services;
    }
}
