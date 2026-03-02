namespace bgsw;
using { cuid, managed } from '@sap/cds/common';

entity Participants : managed {
    @title : 'Personnel Number'
    key personnelNumber: String(8);
    @title : 'Cost Center'
    costCenter: String(5);
    @title : 'Legal Entity'
    legalEntity: String(50);
    @title : 'Company Code'
    companyCode: String(4);
    @title : 'Plant ACSA Receiver'
    plant: String(4);
}

entity Documents : cuid, managed {
    filename  : String;
    mediatype : String;
    content   : LargeBinary @Core.MediaType : mediatype;
}