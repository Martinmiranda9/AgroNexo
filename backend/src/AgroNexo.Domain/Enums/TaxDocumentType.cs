namespace AgroNexo.Domain.Enums;

/// <summary>Qué documento del mes es.</summary>
public enum TaxDocumentType
{
    /// <summary>Factura de compra.</summary>
    PurchaseInvoice = 1,

    /// <summary>Factura de venta.</summary>
    SalesInvoice = 2,

    /// <summary>Liquidación de granos (LPG).</summary>
    GrainSettlement = 3,

    /// <summary>Carta de porte.</summary>
    Waybill = 4,

    /// <summary>Extracto bancario.</summary>
    BankStatement = 5,

    /// <summary>Contrato (alquiler, aparcería, servicios).</summary>
    Contract = 6,

    Other = 7
}
