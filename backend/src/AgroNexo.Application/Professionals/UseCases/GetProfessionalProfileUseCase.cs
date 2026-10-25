using AgroNexo.Application.Common.Helpers;
using AgroNexo.Application.Professionals.DTOs;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Professionals.UseCases;

/// <summary>
/// Retrieves professional profile and capacity metrics by Firebase identifier (`sub`) or Professional ID.
/// </summary>
public class GetProfessionalProfileUseCase : IGetProfessionalProfileUseCase
{
    private readonly IProfessionalRepository _professionalRepository;

    public GetProfessionalProfileUseCase(IProfessionalRepository professionalRepository)
    {
        _professionalRepository = professionalRepository;
    }

    public async Task<ProfessionalProfileResponse?> GetByFirebaseUidAsync(string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return null;

        var professional = await _professionalRepository.GetByFirebaseUidAsync(firebaseUid, cancellationToken);
        return professional == null ? null : ProfessionalProfileMapper.ToResponse(professional);
    }

    public async Task<ProfessionalProfileResponse?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        if (id == Guid.Empty)
            return null;

        var professional = await _professionalRepository.GetByIdAsync(id, cancellationToken);
        return professional == null ? null : ProfessionalProfileMapper.ToResponse(professional);
    }
}
