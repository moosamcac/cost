const cds = require('@sap/cds');
// const axios = require('axios');
const { Participants } = cds.entities('bgsw');
const csv = require('csv-parser');
const csvParse = require('csv-parse/sync');
const stream = require('stream');
const XLSX = require('xlsx');

module.exports = cds.service.impl(async function () {

    // const { Participants, Documents  } = this.entities;
    const { Participants } = cds.entities('bgsw');

    this.on('fnParticipants', async (req) => {
        console.log(req.data);
    });

    this.on('acCreateParticiapants', async (req) => {
        const { personnelNumber, costCenter, legalEntity, companyCode, plant } = req.data;

        const payload = {
            personnelNumber: personnelNumber,
            costCenter: costCenter,
            legalEntity: legalEntity,
            companyCode: companyCode,
            plant: plant
        };

        try {
            await cds.transaction(req).run(
                INSERT.into(Participants).entries(payload)
            );
            return `${personnelNumber} created successfully.`;
        }
        catch (error) {
            console.error(error);
            return `Error creating : ${error.message}`;
        }

    });

    this.on('acUpdateParticipantsNTID', async (req) => {
        // support both unbound and bound invocation
        const payload = req.data || {};
        // try to get NTID from req.params (bound action) or payload
        const personnelNumber = (req.params && (req.params.personnelNumber || (Array.isArray(req.params) && req.params[0]))) || payload.personnelNumber;
        const { costCenter, legalEntity, companyCode, plant } = payload;

        if (!personnelNumber) return `Missing Personnel Number for update`;

        const updateObj = { costCenter, legalEntity, companyCode, plant };

        try {
            await cds.transaction(req).run(
                UPDATE(Participants).set(updateObj).where({ personnelNumber })
            );
            return `${personnelNumber} updated successfully.`;
        } catch (error) {
            console.error(error);
            return `Error updating participant: ${error.message}`;
        }
    });

    this.on('acDeleteParticipants', async (req) => {
        // support both unbound and bound invocation
        const payload = req.data || {};
        const personnelNumber = (req.params && (req.params.personnelNumber || (Array.isArray(req.params) && req.params[0]))) || payload.personnelNumber;
        if (!personnelNumber) return `Missing Personnel Number for delete`;
        try {
            await cds.transaction(req).run(
                DELETE.from(Participants).where({ personnelNumber })
            );
            return `${personnelNumber} deleted successfully.`;
        } catch (error) {
            console.error(error);
            return `Error deleting participant: ${error.message}`;
        }
    });

    this.on('acActivateParticipant', async (req) => {
        const payload = req.data || {};
        const personnelNumber = payload.personnelNumber;
        if (!personnelNumber) return `Missing Personnel Number for activation`;

        const tx = cds.transaction(req);
        try {
            // Read the draft row from generated drafts table
            const draft = await tx.run(SELECT.one.from('BGSWService_Participants_drafts').where({ personnelNumber }));
            if (!draft) return `Draft for ${personnelNumber} not found`;

            // Clean up draft administrative fields
            const DraftAdministrativeData_DraftUUID = draft.DraftAdministrativeData_DraftUUID || (draft.DraftAdministrativeData && draft.DraftAdministrativeData.DraftUUID);
            const data = { ...draft };
            delete data.IsActiveEntity;
            delete data.HasActiveEntity;
            delete data.DraftAdministrativeData;
            delete data.DraftAdministrativeData_DraftUUID;

            // Insert/update into underlying active table `bgsw_Participants`
            const activeExists = await tx.run(SELECT.one.from('bgsw_Participants').where({ personnelNumber }));
            const activePayload = {
                personnelNumber: data.personnelNumber,
                costCenter: data.costCenter,
                legalEntity: data.legalEntity,
                companyCode: data.companyCode,
                plant: data.plant
            };
            if (activeExists) {
                await tx.run(UPDATE('bgsw_Participants').set(activePayload).where({ personnelNumber }));
            } else {
                await tx.run(INSERT.into('bgsw_Participants').entries(activePayload));
            }

            // Remove draft row from drafts table
            await tx.run(DELETE.from('BGSWService_Participants_drafts').where({ personnelNumber }));
            if (DraftAdministrativeData_DraftUUID) {
                await tx.run(DELETE.from('DRAFT.DraftAdministrativeData').where({ DraftUUID: DraftAdministrativeData_DraftUUID }));
            }

            return `${personnelNumber} activated successfully.`;
        } catch (error) {
            console.error(error);
            return `Activation error for ${personnelNumber}: ${error.message}`;
        }
    });

    // handlers for bound actions (in case CDS routes use binding-qualified names)
    this.on('Participants.acUpdateParticipantsNTID', async (req) => {
        // delegate to common update logic
        return this.handlers && this.handlers.acUpdateParticipantsNTID ? this.handlers.acUpdateParticipantsNTID.call(this, req) : null;
    });

    this.on('Participants.acDeleteParticipants', async (req) => {
        return this.handlers && this.handlers.acDeleteParticipants ? this.handlers.acDeleteParticipants.call(this, req) : null;
    });



    // Ensure UUID for Documents
    // this.before('CREATE', 'Documents', req => {
    //     if (!req.data.ID) req.data.ID = cds.utils.uuid();
    // });

    // this.on('PUT', 'Documents.content', async (req, next) => {

    //     console.log("Media upload triggered");

    //     // Let CAP store file first
    //     const result = await next();

    //     const tx = cds.transaction(req);
    //     const rows = [];

    //     const readableStream = req.data;
    //     // In media PUT, req.data IS the stream

    //     await new Promise((resolve, reject) => {
    //         readableStream
    //             .pipe(csv())
    //             .on('data', (row) => {
    //                 rows.push({
    //                     personnelNumber: row.personnelNumber?.trim(),
    //                     costCenter: row.costCenter?.trim(),
    //                     legalEntity: row.legalEntity?.trim(),
    //                     companyCode: row.companyCode?.trim(),
    //                     plant: row.plant?.trim()
    //                 });
    //             })
    //             .on('end', resolve)
    //             .on('error', reject);
    //     });

    //     if (rows.length) {
    //         await tx.run(
    //             UPSERT.into(this.entities.Participants).entries(rows)
    //         );
    //         console.log(`${rows.length} Participants inserted`);
    //     }

    //     return result;
    // });

    //Action for Upload
    // this.on('acUploadCSV', async (req) => {
    //     const buffer = req.data.file; // ArrayBuffer from UI
    //     const rows = [];
    //     const streamPass = new stream.PassThrough();
    //     streamPass.end(Buffer.from(buffer));

    //     await new Promise((resolve, reject) => {
    //         streamPass.pipe(csv())
    //             .on('data', row => rows.push({
    //                 personnelNumber: row.personnelNumber?.trim(),
    //                 costCenter: row.costCenter?.trim(),
    //                 legalEntity: row.legalEntity?.trim(),
    //                 companyCode: row.companyCode?.trim(),
    //                 plant: row.plant?.trim()
    //             }))
    //             .on('end', resolve)
    //             .on('error', reject);
    //     });

    //     if (rows.length) await cds.transaction(req).run(UPSERT.into(this.entities.Participants).entries(rows));

    //     return { inserted: rows.length };
    // });

    this.on('UPDATE', 'Documents', async (req, next) => {

        // Only handle media content upload
        if (!req.target.elements.content) {
            return next();
        }

        // Read raw file stream
        const chunks = [];
        for await (const chunk of req._.req) {
            chunks.push(chunk);
        }

        const buffer = Buffer.concat(chunks);
        console.log("File received, size:", buffer.length);

        let rows = [];

        try {

            // Detect Excel (PK = 80 75 = XLSX signature)
            if (buffer[0] === 80 && buffer[1] === 75) {
                console.log("Excel file detected");

                const workbook = XLSX.read(buffer, { type: 'buffer' });
                const sheet = workbook.Sheets[workbook.SheetNames[0]];
                rows = XLSX.utils.sheet_to_json(sheet);

            } else {
                console.log("CSV file detected");

                const csvText = buffer.toString('utf8');
                rows = csvParse.parse(csvText, {
                    columns: true,
                    skip_empty_lines: true
                });
            }

            console.log("Parsed rows:", rows.length);

            if (rows.length) {

                const payload = rows.map(r => ({
                    personnelNumber: r.personnelNumber?.toString().trim(),
                    costCenter: r.costCenter?.toString().trim(),
                    legalEntity: r.legalEntity?.toString().trim(),
                    companyCode: r.companyCode?.toString().trim(),
                    plant: r.plant?.toString().trim()
                }));

                await cds.transaction(req).run(
                    UPSERT.into(Participants).entries(payload)
                );

                console.log(`${payload.length} Participants inserted/updated`);
            }

        } catch (err) {
            console.error("File processing failed:", err);
            req.error(400, "File processing failed");
        }

        return next();
    });

    // Trigger CSV parsing AFTER content is uploaded
    // this.on('UPDATE', 'Documents', async (req, next) => {

    //     // Let CAP store the file first
    //     const result = await next();

    //     // Only process media upload
    //     if (!req._.req || !req._.req.readable) return result;

    //     const tx = cds.transaction(req);
    //     const rows = [];

    //     const readableStream = req._.req;

    //     await new Promise((resolve, reject) => {
    //         readableStream
    //             .pipe(csv())
    //             .on('data', (row) => {
    //                 rows.push({
    //                     personnelNumber: row.personnelNumber?.trim(),
    //                     costCenter: row.costCenter?.trim(),
    //                     legalEntity: row.legalEntity?.trim(),
    //                     companyCode: row.companyCode?.trim(),
    //                     plant: row.plant?.trim()
    //                 });
    //             })
    //             .on('end', resolve)
    //             .on('error', reject);
    //     });

    //     if (rows.length) {
    //         await tx.run(
    //             UPSERT.into(this.entities.Participants).entries(rows)
    //         );
    //         console.log(`${rows.length} Participants inserted`);
    //     }

    //     return result;
    // });


    // Handle upload and parse CSV
    // this.on('upload', 'Documents', async req => {
    //     const tx = cds.transaction(req);

    //     // Insert document
    //     const doc = await tx.run(
    //         INSERT.into(Documents).entries({
    //             ID: cds.utils.uuid(), // ensure UUID
    //             filename: req.data.filename,
    //             mediatype: req.data.mediatype,
    //             content: req.data.content
    //         })
    //     );

    //     // Parse CSV content
    //     const rows = [];
    //     const bufferStream = new stream.PassThrough();
    //     bufferStream.end(req.data.content);

    //     await new Promise((resolve, reject) => {
    //         bufferStream
    //             .pipe(csv())
    //             .on('data', (row) => {
    //                 rows.push({
    //                     personnelNumber: row.personnelNumber?.trim(),
    //                     costCenter: row.costCenter?.trim(),
    //                     legalEntity: row.legalEntity?.trim(),
    //                     companyCode: row.companyCode?.trim(),
    //                     plant: row.plant?.trim()
    //                 });
    //             })
    //             .on('end', resolve)
    //             .on('error', reject);
    //     });

    //     //Insert into Participants
    //     await tx.run(UPSERT.into(Participants).entries(rows));
    //     return doc;
    // });

});