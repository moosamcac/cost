sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"listreport/test/integration/pages/ParticipantsList",
	"listreport/test/integration/pages/ParticipantsObjectPage"
], function (JourneyRunner, ParticipantsList, ParticipantsObjectPage) {
    'use strict';

    var runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('listreport') + '/test/flp.html#app-preview',
        pages: {
			onTheParticipantsList: ParticipantsList,
			onTheParticipantsObjectPage: ParticipantsObjectPage
        },
        async: true
    });

    return runner;
});

