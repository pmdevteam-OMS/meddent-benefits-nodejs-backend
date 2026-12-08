// const axios = require("axios");
// const fs = require("fs");
// const path = require("path");

// const {
//     UIPATH_API_TRIGGER_URL,
//     UIPATH_PAT,
//     RESULT_PATH,
// } = require("../config/env");

// // --------------------------------------------------
// // POST - Start MedDent Benefits Automation
// // --------------------------------------------------

// const startBenefitsAutomation = async (req, res) => {
//     try {
//         const { patientID, patientName } = req.body;

//         if (!patientID) {
//             return res.status(400).json({
//                 status: "error",
//                 message: "patientID is required",
//             });
//         }

//         if (!UIPATH_API_TRIGGER_URL || !UIPATH_PAT) {
//             return res.status(500).json({
//                 status: "error",
//                 message: "UiPath configuration is missing in .env",
//             });
//         }

//         // Clear previous automation data
//         const filePath = path.join(
//             process.env.DATA_DIR || path.join(__dirname, "../data"),
//             "meddent-benefits-output.json"
//         );

//         fs.writeFileSync(filePath, "", "utf8");

//         console.log(`meddent-benefits-output.json cleared successfully`);
//         console.log("Starting MedDent Benefits Automation...");
//         console.log("Patient ID:", patientID);

//         const response = await axios.post(
//             UIPATH_API_TRIGGER_URL,
//             {
//                 in_RequestId: patientID,
//                 in_RequestPatientName: patientName || "Unknown Patient",
//             },
//             {
//                 headers: {
//                     Authorization: `Bearer ${UIPATH_PAT}`,
//                     "Content-Type": "application/json",
//                 },
//                 timeout: 30000,
//                 validateStatus: () => true,
//             }
//         );

//         // console.log("========== UIPATH API RESPONSE ==========");
//         // console.log("HTTP Status:", response.status);
//         // console.log("Response Data:", JSON.stringify(response.data, null, 2));
//         // console.log("Response Headers:", response.headers);
//         // console.log("=========================================");

//         if (response.status >= 200 && response.status < 300) {
//             return res.status(200).json({
//                 status: "started",
//                 patientID,
//                 uipathStatus: response.status,
//                 uipathResponse: response.data,
//             });
//         }

//         return res.status(response.status).json({
//             status: "error",
//             patientID,
//             message: "UiPath API Trigger returned an error",
//             uipathResponse: response.data,
//         });

//     } catch (error) {
//         console.error("UiPath API error:");
//         console.error("Message:", error.message);
//         console.error("Code:", error.code);
//         console.error("Request path:", error.request?.path);
//         console.error("Response received:", Boolean(error.response));

//         if (error.response) {
//             console.error("HTTP status:", error.response.status);
//             console.error("Response data:", error.response.data);
//         }

//         return res.status(502).json({
//             status: "error",
//             message: "Failed to communicate with UiPath API Trigger",
//             error: error.code || error.message,
//         });
//     }
// };

// // --------------------------------------------------
// // GET - Read MedDent Benefits Result
// // --------------------------------------------------

// const getBenefitsStatus = (req, res) => {
//     res.set("Cache-Control", "no-store, no-cache, must-revalidate");

//     try {
//         if (!fs.existsSync(RESULT_PATH)) {
//             return res.status(200).json({
//                 status: "not_started",
//                 message: "Benefits result file does not exist yet",
//             });
//         }

//         const fileContent = fs.readFileSync(RESULT_PATH, "utf8");

//         if (!fileContent.trim()) {
//             return res.status(200).json({
//                 status: "waiting",
//                 message: "Benefits result file is empty",
//             });
//         }

//         const data = JSON.parse(fileContent);

//         // Handle errors returned by the UiPath workflow.
//         if (data.error) {
//             const errorCode = data.error.code || "WORKFLOW_ERROR";

//             const errorMessage =
//                 data.error.message ||
//                 "MedDent Benefits automation failed";

//             const errorStatusCodes = {
//                 PATIENT_VALIDATION_ERROR: 422,
//                 INVALID_PATIENT_ID: 422,
//                 INVALID_PATIENT_NAME: 422,
//                 PATIENT_NOT_FOUND: 404,
//                 PATIENT_DATA_ERROR: 422,
//                 WORKFLOW_ERROR: 500,
//                 FILE_READ_ERROR: 500,
//                 FILE_WRITE_ERROR: 500,
//                 CONFIGURATION_ERROR: 500,
//                 TIMEOUT_ERROR: 504,
//             };

//             const httpStatus = errorStatusCodes[errorCode] || 422;

//             console.error("UiPath workflow error:", {
//                 code: errorCode,
//                 message: errorMessage,
//                 requestId: data.requestId,
//             });

//             return res.status(httpStatus).json({
//                 status: "query", //error -> query
//                 requestId: data.requestId,
//                 requestPatientName: data.requestPatientName,
//                 currentStep: data.currentStep,
//                 updatedAt: data.updatedAt,
//                 error: {
//                     code: errorCode,
//                     message: errorMessage,
//                 },
//                 steps: data.steps,
//             });
//         }

//         // Return the complete workflow result.
//         return res.status(200).json(data);
//     } catch (error) {
//         console.error("Error reading benefits result:", error);

//         return res.status(500).json({
//             status: "error",
//             error: {
//                 code: "RESULT_READ_ERROR",
//                 message: "Failed to read or parse the benefits result file",
//                 details: error.message,
//             },
//         });
//     }
// };

// module.exports = {
//     startBenefitsAutomation,
//     getBenefitsStatus,
// };


const axios = require("axios");
const fs = require("fs");
const path = require("path");

const {
    UIPATH_API_TRIGGER_URL,
    UIPATH_PAT,
    RESULT_PATH,
} = require("../config/env");

// --------------------------------------------------
// COMMON RESULT FILE PATH
// --------------------------------------------------

const BENEFITS_RESULT_PATH = RESULT_PATH;

console.log("MEDDENT BENEFITS RESULT PATH:", BENEFITS_RESULT_PATH);

// --------------------------------------------------
// POST - Start MedDent Benefits Automation
// --------------------------------------------------

const startBenefitsAutomation = async (req, res) => {
    try {
        const { patientID, patientName } = req.body;

        if (!patientID) {
            return res.status(400).json({
                status: "error",
                message: "patientID is required",
            });
        }

        if (!UIPATH_API_TRIGGER_URL || !UIPATH_PAT) {
            return res.status(500).json({
                status: "error",
                message: "UiPath configuration is missing in .env",
            });
        }

        // Ensure result directory exists
        const resultDirectory = path.dirname(BENEFITS_RESULT_PATH);

        if (!fs.existsSync(resultDirectory)) {
            fs.mkdirSync(resultDirectory, { recursive: true });
        }

        // Clear previous automation result
        fs.writeFileSync(BENEFITS_RESULT_PATH, "", "utf8");

        console.log("======================================");
        console.log("Starting MedDent Benefits Automation");
        console.log("Patient ID:", patientID);
        console.log("Patient Name:", patientName);
        console.log("Cleared Result File:", BENEFITS_RESULT_PATH);
        console.log("======================================");

        const response = await axios.post(
            UIPATH_API_TRIGGER_URL,
            {
                in_RequestId: patientID,
                in_RequestPatientName: patientName || "Unknown Patient",
            },
            {
                headers: {
                    Authorization: `Bearer ${UIPATH_PAT}`,
                    "Content-Type": "application/json",
                },
                timeout: 30000,
                validateStatus: () => true,
            }
        );

        if (response.status >= 200 && response.status < 300) {
            return res.status(200).json({
                status: "started",
                patientID,
                uipathStatus: response.status,
                uipathResponse: response.data,
            });
        }

        return res.status(response.status).json({
            status: "error",
            patientID,
            message: "UiPath API Trigger returned an error",
            uipathResponse: response.data,
        });

    } catch (error) {
        console.error("UiPath API error:", error.message);

        if (error.response) {
            console.error("HTTP Status:", error.response.status);
            console.error("Response Data:", error.response.data);
        }

        return res.status(502).json({
            status: "error",
            message: "Failed to communicate with UiPath API Trigger",
            error: error.code || error.message,
        });
    }
};

// --------------------------------------------------
// GET - Read MedDent Benefits Result
// --------------------------------------------------

const getBenefitsStatus = (req, res) => {
    res.set("Cache-Control", "no-store, no-cache, must-revalidate");

    try {
        // Check result file
        if (!fs.existsSync(BENEFITS_RESULT_PATH)) {
            return res.status(200).json({
                status: "not_started",
                message: "Benefits result file does not exist yet",
            });
        }

        // Read result file
        const fileContent = fs.readFileSync(
            BENEFITS_RESULT_PATH,
            "utf8"
        );

        // Empty file means automation is still running
        if (!fileContent.trim()) {
            return res.status(200).json({
                status: "waiting",
                message: "Benefits result file is empty",
            });
        }

        // Parse JSON safely
        let data;

        try {
            data = JSON.parse(fileContent.trim());
        } catch (parseError) {
            console.error("======================================");
            console.error("INVALID BENEFITS RESULT JSON");
            console.error("File:", BENEFITS_RESULT_PATH);
            console.error("Parse Error:", parseError.message);
            console.error("Raw Content:", JSON.stringify(fileContent));
            console.error("======================================");

            return res.status(200).json({
                status: "waiting",
                message: "Waiting for UiPath to finish writing the benefits result",
            });
        }

        // Validate parsed JSON structure
        if (!data || typeof data !== "object" || Array.isArray(data)) {
            return res.status(200).json({
                status: "waiting",
                message: "Benefits result JSON is not a valid object",
            });
        }

        // console.log(
        //     "Benefits result received:",
        //     data.requestId,
        //     data.status
        // );

        // --------------------------------------------------
        // HANDLE UIPATH WORKFLOW ERRORS
        // --------------------------------------------------

        if (data.error) {
            const errorCode = data.error.code || "WORKFLOW_ERROR";

            const errorMessage =
                data.error.message ||
                "MedDent Benefits automation failed";

            const errorStatusCodes = {
                PATIENT_VALIDATION_ERROR: 422,
                INVALID_PATIENT_ID: 422,
                INVALID_PATIENT_NAME: 422,
                PATIENT_NOT_FOUND: 404,
                PATIENT_DATA_ERROR: 422,
                WORKFLOW_ERROR: 500,
                FILE_READ_ERROR: 500,
                FILE_WRITE_ERROR: 500,
                CONFIGURATION_ERROR: 500,
                TIMEOUT_ERROR: 504,
            };

            const httpStatus = errorStatusCodes[errorCode] || 422;

            console.error("UiPath workflow error:", {
                code: errorCode,
                message: errorMessage,
                requestId: data.requestId,
            });

            return res.status(httpStatus).json({
                status: "query",
                requestId: data.requestId,
                requestPatientName: data.requestPatientName,
                currentStep: data.currentStep,
                updatedAt: data.updatedAt,
                error: {
                    code: errorCode,
                    message: errorMessage,
                },
                steps: data.steps,
            });
        }

        // --------------------------------------------------
        // RETURN COMPLETE WORKFLOW RESULT
        // --------------------------------------------------

        return res.status(200).json(data);

    } catch (error) {
        console.error("Error reading benefits result:", error);

        return res.status(500).json({
            status: "error",
            error: {
                code: "RESULT_READ_ERROR",
                message: "Failed to read or parse the benefits result file",
                details: error.message,
            },
        });
    }
};

// --------------------------------------------------
// EXPORT CONTROLLERS
// --------------------------------------------------

module.exports = {
    startBenefitsAutomation,
    getBenefitsStatus,
};