using BGSWService as service from '../../srv/schema';
annotate service.Participants with @(
    UI.FieldGroup #GeneratedGroup : {
        $Type : 'UI.FieldGroupType',
        Data : [
            {
                $Type : 'UI.DataField',
                Value : personnelNumber,
            },
            {
                $Type : 'UI.DataField',
                Value : costCenter,
            },
            {
                $Type : 'UI.DataField',
                Value : legalEntity,
            },
            {
                $Type : 'UI.DataField',
                Value : companyCode,
            },
            {
                $Type : 'UI.DataField',
                Value : plant,
            },
        ],
    },
    UI.Facets : [
        {
            $Type : 'UI.ReferenceFacet',
            ID : 'GeneratedFacet1',
            Label : 'General Information',
            Target : '@UI.FieldGroup#GeneratedGroup',
        },
    ],
    UI.LineItem : [
        {
            $Type : 'UI.DataField',
            Value : personnelNumber,
        },
        {
            $Type : 'UI.DataField',
            Value : costCenter,
        },
        {
            $Type : 'UI.DataField',
            Value : legalEntity,
        },
        {
            $Type : 'UI.DataField',
            Value : companyCode,
        },
        {
            $Type : 'UI.DataField',
            Value : plant,
        },
    ],
);

