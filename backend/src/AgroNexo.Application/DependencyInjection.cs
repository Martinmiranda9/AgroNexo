using AgroNexo.Application.Common.Interfaces;
using AgroNexo.Application.Common.Validators;
using AgroNexo.Application.Identity.UseCases;
using AgroNexo.Application.Farms.Services;
using AgroNexo.Application.Farms.UseCases;
using AgroNexo.Application.Matching.ScoringEngine;
using AgroNexo.Application.Matching.UseCases;
using AgroNexo.Application.Producers.UseCases;
using AgroNexo.Application.Professionals.UseCases;
using AgroNexo.Application.Taxes.Services;
using AgroNexo.Application.Taxes.UseCases;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace AgroNexo.Application;

/// <summary>
/// Service collection extension methods for configuring Application layer dependencies.
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        // Ownership Validator
        services.AddScoped<IOwnershipValidator, OwnershipValidator>();

        // Scoring Engine
        services.AddSingleton<IScoringEngine, ScoringEngine>();

        // Identity Use Cases
        services.AddScoped<IRegisterUserUseCase, RegisterUserUseCase>();
        services.AddScoped<IGetCurrentUserUseCase, GetCurrentUserUseCase>();

        // Producer Use Cases
        services.AddScoped<IGetProducerProfileUseCase, GetProducerProfileUseCase>();
        services.AddScoped<IUpdateProducerProfileUseCase, UpdateProducerProfileUseCase>();

        // Professional Use Cases
        services.AddScoped<IGetProfessionalProfileUseCase, GetProfessionalProfileUseCase>();
        services.AddScoped<IUpdateProfessionalProfileUseCase, UpdateProfessionalProfileUseCase>();
        services.AddScoped<IGetPublicProfessionalProfileUseCase, GetPublicProfessionalProfileUseCase>();

        // Farm Use Cases
        services.AddScoped<ICreateFarmUseCase, CreateFarmUseCase>();
        services.AddScoped<IGetFarmsUseCase, GetFarmsUseCase>();
        services.AddScoped<IUpdateFarmUseCase, UpdateFarmUseCase>();
        services.AddScoped<IDeleteFarmUseCase, DeleteFarmUseCase>();
        services.AddScoped<IArchiveFarmUseCase, ArchiveFarmUseCase>();

        // Equipo del campo (espacio de trabajo compartido)
        services.AddScoped<IFarmAccessService, FarmAccessService>();
        services.AddScoped<IGetFarmCandidatesUseCase, GetFarmCandidatesUseCase>();
        services.AddScoped<IManageFarmMembersUseCase, ManageFarmMembersUseCase>();
        services.AddScoped<IGetWorkspacesUseCase, GetWorkspacesUseCase>();

        // Tablero del campo: campañas, lotes con cultivos y actividades
        services.TryAddSingleton(TimeProvider.System);
        services.AddScoped<IFarmActivityResponseFactory, FarmActivityResponseFactory>();
        services.AddScoped<ILotAuthorDirectory, LotAuthorDirectory>();
        services.AddScoped<IManageCampaignsUseCase, ManageCampaignsUseCase>();
        services.AddScoped<IManageLotsUseCase, ManageLotsUseCase>();
        services.AddScoped<IManageLotTagsUseCase, ManageLotTagsUseCase>();
        services.AddScoped<IManageCampaignPlanUseCase, ManageCampaignPlanUseCase>();
        services.AddScoped<IManageHarvestUseCase, ManageHarvestUseCase>();
        services.AddScoped<IManageFarmActivitiesUseCase, ManageFarmActivitiesUseCase>();
        services.AddScoped<IManageWorkOrderShareLinksUseCase, ManageWorkOrderShareLinksUseCase>();
        services.AddScoped<IExportWorkOrderPdfUseCase, ExportWorkOrderPdfUseCase>();
        services.AddScoped<IGetFarmDashboardUseCase, GetFarmDashboardUseCase>();

        // Espacio del contador: datos fiscales del campo
        services.AddScoped<IManageFarmTaxEntitiesUseCase, ManageFarmTaxEntitiesUseCase>();
        services.AddScoped<ITaxStatusResponseFactory, TaxStatusResponseFactory>();
        services.AddScoped<IManageTaxStatusUseCase, ManageTaxStatusUseCase>();
        services.AddScoped<ITaxDataAccess, TaxDataAccess>();
        services.AddScoped<ITaxDeadlineService, TaxDeadlineService>();
        services.AddScoped<IManageTaxDeadlinesUseCase, ManageTaxDeadlinesUseCase>();
        services.AddScoped<IManageTaxDocumentsUseCase, ManageTaxDocumentsUseCase>();
        services.AddScoped<IGetAccountantPortfolioUseCase, GetAccountantPortfolioUseCase>();

        // Matching Use Cases
        services.AddScoped<IGenerateMatchRecommendationsUseCase, GenerateMatchRecommendationsUseCase>();
        services.AddScoped<IGetMatchRecommendationsUseCase, GetMatchRecommendationsUseCase>();
        services.AddScoped<ICreateMatchUseCase, CreateMatchUseCase>();
        services.AddScoped<IGetMatchesUseCase, GetMatchesUseCase>();
        services.AddScoped<IUpdateMatchStatusUseCase, UpdateMatchStatusUseCase>();

        return services;
    }
}
