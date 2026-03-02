sap.ui.define([
        "sap/m/MessageToast",
        "sap/m/MessageBox",
        "sap/ui/unified/FileUploader"
], function (MessageToast, MessageBox) {
        'use strict';

        function _createUploadController(oExtensionAPI) {
                var oUploadDialog;
                function setOkButtonEnabled(bOk) {
                        oUploadDialog && oUploadDialog.getBeginButton().setEnabled(bOk);
                }
                function setDialogBusy(bBusy) {
                        oUploadDialog.setBusy(bBusy)
                }
                function closeDialog() {
                        oUploadDialog && oUploadDialog.close()
                }
                function showError(sMessage) {
                        MessageBox.error(sMessage || "Upload failed")
                }
                function byId(sId) {
                        return sap.ui.core.Fragment.byId("uploadDialog", sId);
                }
                return {
                        onBeforeOpen: function (oEvent) {
                                oUploadDialog = oEvent.getSource();
                                oExtensionAPI.addDependent(oUploadDialog);
                        },
                        onAfterClose: function (oEvent) {
                                oExtensionAPI.removeDependent(oUploadDialog);
                                oUploadDialog.destroy();
                                oUploadDialog = undefined;
                        },
                        onFileChange: function (oEvent) {
                                const file = oEvent.getParameter("files")?.[0];
                                if (!file) return;
                                this._file = file;
                                MessageToast.show("File selected: " + file.name);
                        },
                        onOk: function (oEvent) {
                                var that = this;

                                if (!this._file) {
                                        return sap.m.MessageToast.show("Please select a CSV or Excel file first.");
                                }

                                var serviceUrl = window.location.origin + "/odata/v4/bgsw/Documents";

                                $.ajax({
                                        url: serviceUrl,
                                        method: "POST",
                                        contentType: "application/json",
                                        data: JSON.stringify({
                                                filename: this._file.name,
                                                mediatype: this._file.type || "application/octet-stream"
                                        }),
                                        success: function (meta) {
                                                var putUrl = serviceUrl + "(" + meta.ID + ")/content/$value";

                                                var reader = new FileReader();
                                                reader.onload = function (e) {
                                                        var arrayBuffer = e.target.result;

                                                        $.ajax({
                                                                url: putUrl,
                                                                method: "PUT",
                                                                data: arrayBuffer,
                                                                processData: false,
                                                                contentType: that._file.type || "application/octet-stream",
                                                                success: function () {
                                                                        sap.m.MessageToast.show("Upload Completed");
                                                                        sap.ui.core.BusyIndicator.hide();
                                                                        closeDialog();
                                                                },
                                                                error: function (xhr) {
                                                                        sap.m.MessageToast.show("Upload Failed: " + xhr.responseText);
                                                                        sap.ui.core.BusyIndicator.hide();
                                                                        closeDialog();
                                                                }
                                                        });
                                                };

                                                reader.onerror = function (err) {
                                                        sap.m.MessageToast.show("File read failed: " + err);
                                                };

                                                reader.readAsArrayBuffer(that._file);
                                        },
                                        error: function (xhr) {
                                                sap.m.MessageToast.show("Metadata creation failed: " + xhr.responseText);
                                        }
                                });
                        },
                        onCancel: function (oEvent) {
                                closeDialog();
                        },
                        onTypeMismatch: function (oEvent) {
                                var sSupportedFileTypes = oEvent
                                        .getSource()
                                        .getFileType()
                                        .map(function (sFileType) {
                                                return "*." + sFileType;
                                        })
                                        .join(", ");
                                showError(
                                        "The file type *." +
                                        oEvent.getParameter("fileType") +
                                        " is not supported. Choose one of the following types: " +
                                        sSupportedFileTypes
                                );
                        },
                        onFileAllowed: function (oEvent) {
                                setOkButtonEnabled(true)
                        },
                        onFileEmpty: function (oEvent) {
                                setOkButtonEnabled(false)
                        },
                        onUploadComplete: function (oEvent) {
                                var iStatus = oEvent.getParameter("status");
                                var oFileUploader = oEvent.getSource()
                                oFileUploader.clear();
                                setOkButtonEnabled(false)
                                setDialogBusy(false)
                                if (iStatus >= 400) {
                                        var oRawResponse = JSON.parse(oEvent.getParameter("responseRaw"));
                                        showError(oRawResponse && oRawResponse.error && oRawResponse.error.message);
                                } else {
                                        MessageToast.show("Uploaded successfully");
                                        oExtensionAPI.refresh()
                                        closeDialog();
                                }
                        }
                };
        }

        return {
                /**
                 * Generated event handler.
                 *
                 * @param oContext the context of the page on which the event was fired. `undefined` for list report page.
                 * @param aSelectedContexts the selected contexts of the table rows.
                 */
                UploadMigM: function (oContext, aSelectedContexts) {
                        var oController = _createUploadController(this);
                        this.loadFragment({
                                id: "uploadDialog",
                                name: "listreport.ext.fragment.UploadDialog",
                                controller: oController
                        }).then(function (oDialog) {
                                oDialog.open();
                        });
                        MessageToast.show("Custom handler invoked.");
                },

                // ✅ Download Template as real .xlsx with RED color headers using ExcelJS
                DownloadTemplate: function (oContext, aSelectedContexts) {
                        try {
                                // ✅ Step 1: Load ExcelJS from CDN
                                var oScript = document.createElement("script");
                                oScript.src = "https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.3.0/exceljs.min.js";

                                oScript.onload = function () {
                                        try {
                                                // ✅ Step 2: Create Workbook and Worksheet
                                                var oWorkbook = new ExcelJS.Workbook();
                                                var oWorksheet = oWorkbook.addWorksheet("Participants");

                                                // ✅ Step 3: Define columns with width
                                                oWorksheet.columns = [
                                                        { header: "personnelNumber", key: "personnelNumber", width: 20 },
                                                        { header: "costCenter", key: "costCenter", width: 20 },
                                                        { header: "legalEntity", key: "legalEntity", width: 20 },
                                                        { header: "companyCode", key: "companyCode", width: 20 },
                                                        { header: "plant", key: "plant", width: 20 }
                                                ];

                                                // ✅ Step 4: Apply RED color to personnelNumber (col A) and costCenter (col B)
                                                //           Apply normal bold BLACK to legalEntity, companyCode, plant
                                                oWorksheet.getRow(1).eachCell(function (oCell, colNumber) {
                                                        if (colNumber === 1 || colNumber === 2) {
                                                                // 🔴 RED font for personnelNumber and costCenter
                                                                oCell.font = {
                                                                        bold: true,
                                                                        color: { argb: "FFFF0000" } // Red
                                                                };
                                                        } else {
                                                                // ⚫ Normal black font for other headers
                                                                oCell.font = {
                                                                        bold: false,
                                                                        color: { argb: "FF000000" } // Black
                                                                };
                                                        }
                                                });

                                                // ✅ Step 5: Write and trigger download
                                                oWorkbook.xlsx.writeBuffer().then(function (oBuffer) {
                                                        var oBlob = new Blob([oBuffer], {
                                                                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                                                        });
                                                        var oLink = document.createElement("a");
                                                        oLink.href = URL.createObjectURL(oBlob);
                                                        oLink.download = "ParticipantsTemplate.xlsx";
                                                        document.body.appendChild(oLink);
                                                        oLink.click();
                                                        document.body.removeChild(oLink);
                                                        URL.revokeObjectURL(oLink.href);

                                                        MessageToast.show("Template downloaded successfully.");
                                                });

                                        } catch (oInnerError) {
                                                MessageBox.error("Failed to generate template: " + oInnerError.message);
                                        }
                                };

                                oScript.onerror = function () {
                                        MessageBox.error("Failed to load ExcelJS library. Check your internet connection.");
                                };

                                document.head.appendChild(oScript);

                        } catch (oError) {
                                MessageBox.error("Failed to download template: " + oError.message);
                        }
                }
        };
});