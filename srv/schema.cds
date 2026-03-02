using bgsw from '../db/schema';

service BGSWService {

    @odata.draft.enabled: true
    entity Participants as projection on bgsw.Participants;
    // Funtion Import
    // this code for enable a JS function (GET) call
    function fnParticipants(participant : String) returns String;
    // this code for enable a JS function (POST) call
    action   acCreateParticiapants(personnelNumber : String, costCenter : String, legalEntity : String, companyCode : String, plant : String)    returns String;
    // this code for enable a JS function (UPDATE) call
    action   acUpdateParticipantsNTID(personnelNumber : String, costCenter : String, legalEntity : String, companyCode : String, plant : String) returns String;
    // action for DELETE
    action   acDeleteParticipants(personnelNumber : String) returns String;
    // action to activate a draft for a given personnelNumber
    action   acActivateParticipant(personnelNumber : String) returns String;

    action acUploadCSV(file: LargeBinary) returns String;

    entity Documents as projection on bgsw.Documents;

}