using AgroNexo.Application.Common.Interfaces;
using AgroNexo.Application.Farms.Services;
using AgroNexo.Domain.Interfaces;
using AgroNexo.Infrastructure.Data;
using AgroNexo.Infrastructure.Repositories;
using AgroNexo.Infrastructure.Services;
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
