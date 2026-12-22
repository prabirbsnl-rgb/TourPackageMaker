import OrbitzSelect from "../components/OrbitzSelect.jsx";



import React, {
    useEffect,
    useMemo,
    useState
} from "react";


import {
    getClients,
    getClientChangeHistory,
    deleteClientHistoryRecord,
    createClient,
    updateClient,
    deleteClient
} from "../utils/clientStorage";


import {
    getAllLeads,
    createLead,
    updateLead
} from "../utils/leadStorage";


import ClientDetailsModal from "../components/ClientDetailsModal";


import LeadForm from "../components/LeadForm";

import {
    getAllDraftsFromFirestore
} from "../utils/quotationStorage";


import {
    getAllServiceRecords
} from "../utils/clientServiceStorage";




const CLIENT_TYPES = [
    "Individual",
    "Agency",
    "Corporate"
];

const CLIENT_STATUSES = [
    "Active",
    "Inactive"
];

const emptyClient = {
    clientId: "",
    clientName: "",
    contactPerson: "",
    mobile: "",
    email: "",
    clientType: "Individual",
    city: "",
    address: "",
    source: "",
    status: "Active",
    notes: ""
};



export default function ClientAgencyMaster({
    onBackToWorkspace,
    onOpenLead,
    onEditClient,
    clientToEdit,
    currentUser,
    userProfile,
    onOpenServiceRecord,
    returnToClientDetails,
    onConsumeClientDetailsReturn
}) {

    const [clients, setClients] = useState([]);

    const [clientHistory, setClientHistory] = useState([]);

    const [leads, setLeads] = useState([]);

    const [quotations, setQuotations] = useState([]);


    const [serviceRecords, setServiceRecords] =
    useState([]);

    const [selectedService, setSelectedService] = useState("all");

const [selectedClientHistory, setSelectedClientHistory] =
    useState(null);


    const [historyToDelete, setHistoryToDelete] =
    useState(null);

const [isDeletingHistory, setIsDeletingHistory] =
    useState(false);


    const selectedHistoryRecords = selectedClientHistory
    ? clientHistory
        .filter(
            history =>
                history.clientDocId === selectedClientHistory.id
        )
        .sort((a, b) => {
            const dateA = a.changedAt?.toDate
                ? a.changedAt.toDate()
                : new Date(a.changedAt);

            const dateB = b.changedAt?.toDate
                ? b.changedAt.toDate()
                : new Date(b.changedAt);

            return dateB - dateA;
        })
    : [];



    

    useEffect(() => {
    let active = true;

    async function loadClients() {
    try {
        const [savedClients, savedHistory] =
            await Promise.all([
                getClients(),
                getClientChangeHistory()
            ]);

        if (active) {
            setClients(savedClients);
            setClientHistory(savedHistory);
        }

    } catch (error) {
        console.error(
            "Failed to load Client Master data:",
            error
        );
    }
}

    loadClients();

    return () => {
        active = false;
    };
}, []);



useEffect(() => {
    let active = true;

    async function loadQuotations() {
        try {
            const savedQuotations =
                await getAllDraftsFromFirestore();

           if (active) {
    

    setQuotations(
        savedQuotations || []
    );
}
        } catch (error) {
            console.error(
                "Failed to load quotations:",
                error
            );
        }
    }

    loadQuotations();

    return () => {
        active = false;
    };
}, []);



useEffect(() => {
    let active = true;

    async function loadLeads() {
        try {
            const savedLeads =
                await getAllLeads();

            if (active) {
                setLeads(savedLeads);
            }
        } catch (error) {
            console.error(
                "Failed to load leads:",
                error
            );
        }
    }

    loadLeads();

    return () => {
        active = false;
    };
}, []);




useEffect(() => {
  let active = true;

  async function loadServiceRecords() {
    try {
      const savedRecords = await getAllServiceRecords();



if (active) {
    setServiceRecords(savedRecords || []);
}
    } catch (error) {
      console.error("Failed to load service records:", error);
    }
  }

  loadServiceRecords();

  return () => {
    active = false;
  };
}, []);




    const [searchText, setSearchText] =
        useState("");

    const [selectedClient, setSelectedClient] =
        useState(null);

    useEffect(() => {
        if (returnToClientDetails?.client) {
            setSelectedClient(returnToClientDetails.client);
            onConsumeClientDetailsReturn?.();
        }
    }, [returnToClientDetails, onConsumeClientDetailsReturn]);


        const [leadFormData, setLeadFormData] =
    useState({
        source: "Direct Office",
        sourceDetail: "",
        leadTitle: "",
        name: "",
        mobile: "",
        email: "",
        destination: "",
        travelFrom: "",
        travelTo: "",
        adults: "",
        children: "",
        budget: "",
        assignedTo: "",
        status: "New",
        nextFollowUp: "",
        campaign: "",
        requirement: "",
        notes: ""
    });

const [showLeadForm, setShowLeadForm] =
    useState(false);

const [savingLead, setSavingLead] =
    useState(false);



    const [editingClient, setEditingClient] =
        useState(null);


        const [pendingClientUpdate, setPendingClientUpdate] =
    useState(null);

const [savingClientUpdate, setSavingClientUpdate] = useState(false);



        useEffect(() => {
    if (!clientToEdit) {
        return;
    }

    setEditingClient({
        ...clientToEdit
    });
}, [clientToEdit]);




   const filteredClients = useMemo(() => {
    const search = searchText.trim().toLowerCase();

    let serviceFilteredClients = clients;

    if (selectedService === "travelPackage") {
        const travelPackageClientIds = new Set(
            leads
                .filter(lead => lead.clientId || lead.clientDocId)
                .flatMap(lead => [
                    lead.clientId,
                    lead.clientDocId
                ].filter(Boolean))
        );

        serviceFilteredClients = clients.filter(client =>
            travelPackageClientIds.has(client.clientId) ||
            travelPackageClientIds.has(client.id)
        );

    } else if (selectedService !== "all") {
        const serviceClientIds = new Set(
            serviceRecords
                .filter(record =>
                    record.serviceType === selectedService
                )
                .flatMap(record => [
                    record.clientId,
                    record.clientDocId
                ].filter(Boolean))
        );

        serviceFilteredClients = clients.filter(client =>
            serviceClientIds.has(client.clientId) ||
            serviceClientIds.has(client.id)
        );
    }

    if (!search) {
        return serviceFilteredClients;
    }

    return serviceFilteredClients.filter(client =>
        [
            client.clientId,
            client.clientName,
            client.contactPerson,
            client.mobile,
            client.email,
            client.city,
            client.clientType
        ]
            .filter(Boolean)
            .some(value =>
                String(value)
                    .toLowerCase()
                    .includes(search)
            )
    );

}, [clients, leads, serviceRecords, selectedService, searchText]);




    function openNewClient() {

        setEditingClient({
            ...emptyClient
        });

        setSelectedClient(null);
    }


    function openEditClient(client) {



         console.log(
        "OPEN EDIT CLIENT DEBUG:",
        {
            firestoreId: client?.id,
            clientId: client?.clientId,
            clientName: client?.clientName
        }
    );




        setEditingClient({
            ...client
        });

        setSelectedClient(null);
    }


   async function handleSaveClient() {

    if (!editingClient.clientName.trim()) {
        alert("Client / Agency Name is required.");
        return;
    }

    try {


        // DUPLICATE MOBILE NUMBER VALIDATION
const enteredMobile = (editingClient.mobile || "").trim();

if (enteredMobile) {
    const duplicateClient = clients.find(client =>
        client.clientId !== editingClient.clientId &&
        (client.mobile || "").trim() === enteredMobile
    );

    if (duplicateClient) {
        alert(
            `This mobile number is already registered to another client.\n\n` +
            `Client ID: ${duplicateClient.clientId}\n` +
            `Client Name: ${duplicateClient.clientName}\n\n` +
            `Please verify the number before saving.`
        );

        return;
    }
}


        // EXISTING CLIENT — PREPARE CHANGE PREVIEW
        if (editingClient.clientId) {

            const existingClient = clients.find(
                client =>
                    client.clientId === editingClient.clientId
            );

            if (!existingClient) {
                alert("Existing client record not found.");
                return;
            }

            const ignoredFields = [
                "id",
                "clientId",
                "createdAt",
                "updatedAt"
            ];

            const changedFields = [];

            Object.keys(editingClient).forEach(key => {

                if (ignoredFields.includes(key)) return;

                const oldValue = existingClient[key] ?? "";
                const newValue = editingClient[key] ?? "";

                if (
                    JSON.stringify(oldValue) !==
                    JSON.stringify(newValue)
                ) {
                    changedFields.push({
                        field: key,
                        oldValue,
                        newValue
                    });
                }
            });

            if (changedFields.length > 0) {

                // Close the edit drawer before showing the confirmation preview.
                // Keep the pending snapshot so confirmation can proceed independently.
                setEditingClient(null);

                setPendingClientUpdate({
                    client: { ...editingClient },
                    changedFields
                });

                return;
            }

            setEditingClient(null);
            return;
        }

        // NEW CLIENT
        const newClient = await createClient(editingClient);

        setClients(previous => [
            newClient,
            ...previous
        ]);

        setEditingClient(null);

    } catch (error) {

        console.error(
            "Failed to save client:",
            error
        );

        alert("Unable to save client. Please try again.");
    }
}


    async function handleConfirmClientUpdate(syncLinkedLeads) {
        const pending = pendingClientUpdate;
        if (!pending || savingClientUpdate) return;

        if (
            !currentUser?.uid ||
            !userProfile?.username ||
            !userProfile?.role
        ) {
            alert("Unable to verify your staff identity. Please log in again and retry.");
            return;
        }

        const mobileChanged = pending.changedFields.some(field => field.field === "mobile");
        let linkedLeads = [];
        const updatedLeadIds = [];
        let previousLeadMobiles = [];
        let clientSaved = false;

        setSavingClientUpdate(true);
        try {
            // Refresh the Lead list before deciding which records are linked.
            const latestLeads = await getAllLeads();
            linkedLeads = (latestLeads || []).filter(lead =>
                (pending.client.id && lead.clientDocId === pending.client.id) ||
                (pending.client.clientId && lead.clientId === pending.client.clientId)
            );

            if (mobileChanged && syncLinkedLeads && linkedLeads.length > 0) {
                previousLeadMobiles = linkedLeads.map(lead => ({
                    id: lead.id,
                    mobile: lead.mobile || ""
                }));
                for (const lead of linkedLeads) {
                    await updateLead(lead.id, { mobile: pending.client.mobile || "" });
                    updatedLeadIds.push(lead.id);
                }
            }

            await updateClient(
                pending.client.id,
                { ...pending.client },
                {
                    uid: currentUser.uid,
                    username: userProfile.username,
                    role: userProfile.role,
                    reason: "Client details updated from Client Agency Master"
                }
            );
            clientSaved = true;

            const [updatedHistory, refreshedLeads] = await Promise.all([
                getClientChangeHistory(),
                getAllLeads()
            ]);
            setClientHistory(updatedHistory);
            setLeads(refreshedLeads || []);
            setClients(previous => previous.map(client =>
                client.clientId === pending.client.clientId
                    ? { ...client, ...pending.client }
                    : client
            ));

            setPendingClientUpdate(null);
            setEditingClient(null);
            alert(
                mobileChanged && syncLinkedLeads && linkedLeads.length > 0
                    ? `Client and ${linkedLeads.length} linked Lead(s) updated successfully.`
                    : "Client details updated successfully."
            );
        } catch (error) {
            console.error("Client update failed:", error);

            // If the Client write failed, restore any Leads already changed.
            // Once the Client write succeeds, never roll Leads back because a
            // later UI refresh/history read failed.
            for (const previous of previousLeadMobiles) {
                if (!clientSaved && updatedLeadIds.includes(previous.id)) {
                    try {
                        await updateLead(previous.id, { mobile: previous.mobile });
                    } catch (rollbackError) {
                        console.error("Unable to roll back linked Lead mobile:", previous.id, rollbackError);
                    }
                }
            }

            alert(error?.message || "Unable to update customer details. Please try again.");
        } finally {
            setSavingClientUpdate(false);
        }
    }


    async function handleDeleteClient(client) {

    const confirmed =
        window.confirm(
            `Delete "${client.clientName}" from Client / Agency Master?`
        );

    if (!confirmed) {
        return;
    }

    try {

        await deleteClient(
            client.id
        );

        setClients(previous =>
            previous.filter(
                item =>
                    item.clientId !==
                    client.clientId
            )
        );

        setSelectedClient(null);

    } catch (error) {

        console.error(
            "Failed to delete client:",
            error
        );

        alert(
    error.message ||
    "Unable to delete client. Please try again."
);
    }
}


function handleLeadFormChange(event) {
    const { name, value } = event.target;

    setLeadFormData(previous => ({
        ...previous,
        [name]: value
    }));
}



async function handleCreateLeadFromClient() {
    if (!leadFormData.name.trim()) {
        alert("Client Name is required.");
        return;
    }

    if (!leadFormData.mobile.trim()) {
        alert("Mobile number is required.");
        return;
    }

    if (!selectedClient) {
        alert("No Client selected.");
        return;
    }

    try {
        setSavingLead(true);

        // Create an independent Lead.
        // Do NOT automatically associate it with Client Master.

        const newLead = await createLead({
            ...leadFormData
        });

        setLeads(previous => [
            newLead,
            ...previous
        ]);

        setShowLeadForm(false);

        setLeadFormData({
            source: "Direct Office",
            sourceDetail: "",
            leadTitle: "",
            name: "",
            mobile: "",
            email: "",
            destination: "",
            travelFrom: "",
            travelTo: "",
            adults: "",
            children: "",
            budget: "",
            assignedTo: "",
            status: "New",
            nextFollowUp: "",
            campaign: "",
            requirement: "",
            notes: ""
        });

    } catch (error) {
        console.error(
            "Failed to create lead:",
            error
        );

        alert(
            "Unable to create Lead. Please try again."
        );
    } finally {
        setSavingLead(false);
    }
}





    const labelStyle = {
        display: "block",
        marginBottom: "7px",
        fontSize: "10.5px",
        fontWeight: 900,
        color: "#31547e",
        textTransform: "uppercase",
        letterSpacing: "0.45px"
    };

    const fieldStyle = {
        width: "100%",
        boxSizing: "border-box",
        border: "1px solid #c8d7e9",
        borderRadius: "10px",
        padding: "11px 13px",
        minHeight: "42px",
        fontSize: "13px",
        fontWeight: 600,
        color: "#17365f",
        outline: "none",
        background: "#ffffff",
        boxShadow: "0 1px 3px rgba(25, 55, 95, 0.04)"
    };



    const SERVICE_FILTERS = [
    { value: "all", label: "All Clients" },
    { value: "travelPackage", label: "Travel Package" },
    { value: "Flight Ticket", label: "Flight Ticket" },
    { value: "Visa Services", label: "Visa Services" },
    { value: "Hotel Services", label: "Hotel Services" },
    { value: "Passport Services", label: "Passport Services" },
    { value: "Train Ticket", label: "Train Ticket" },
    { value: "Forex", label: "Forex / Currency Exchange" },
    { value: "Cruise Services", label: "Cruise Services" },
    { value: "Travel Insurance", label: "Travel Insurance" }
];



    return (
        <div
            style={{
                minHeight:
                    "calc(100vh - 62px)",
                width: "100%",
                background: "#f4f7fa",
                padding:
                    "20px 26px 32px",
                boxSizing: "border-box"
            }}
        >

           
{/* PAGE HEADER */}

<div
    style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "14px",
        padding: "10px 20px",
        marginBottom: "10px",
        minHeight: "66px",
        background: "linear-gradient(105deg, #a9d9d2 0%, #cce8e2 45%, #eff8f5 100%)",
        border: "1px solid #b9ddd4",
        borderRadius: "12px",
        boxShadow: "0 3px 9px rgba(23, 102, 92, 0.08)",
        boxSizing: "border-box",
    }}
>
    {/* PAGE TITLE */}

    <div>
        <h1
            style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                margin: 0,
                fontSize: "23px",
                fontWeight: 900,
                color: "#17665c",
                letterSpacing: "-0.3px",
            }}
        >
            <span
                aria-hidden="true"
                style={{
                    width: "42px",
                    height: "42px",
                    minWidth: "42px",
                    borderRadius: "50%",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "linear-gradient(145deg, #253b70 0%, #5267a8 100%)",
                    boxShadow: "0 3px 8px rgba(37, 59, 112, 0.24)",
                    border: "1px solid rgba(255,255,255,0.85)",
                }}
            >
                <svg
                    width="25"
                    height="25"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    style={{ display: "block", flex: "0 0 auto" }}
                >
                    <circle cx="9" cy="8" r="3.1" fill="#FFFFFF" />
                    <path d="M2.8 19.2c.25-3.35 2.7-5.55 6.2-5.55s5.95 2.2 6.2 5.55c.03.45-.3.8-.75.8H3.55c-.45 0-.78-.35-.75-.8Z" fill="#FFFFFF" />
                    <path d="M16.2 5.45a2.75 2.75 0 0 1 0 5.35" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
                    <path d="M17.1 13.95c2.45.55 3.85 2.35 4.05 4.95.03.4-.28.72-.68.72h-3.1" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
                    <circle cx="9" cy="8" r="3.1" stroke="#FFFFFF" strokeWidth="0.35" />
                </svg>
            </span>
            Client Master
        </h1>

        <p
            style={{
                margin: "5px 0 0",
                fontSize: "12px",
                fontWeight: 500,
                color: "#426f68",
            }}
        >
            Central database for clients.
        </p>
    </div>

    {/* PAGE ACTIONS */}

    <div
        style={{
            display: "flex",
            gap: "9px",
            alignItems: "center",
            flexWrap: "wrap",
        }}
    >


        <button
            type="button"
            onClick={openNewClient}
            style={{
    background: "linear-gradient(105deg, #a9d9d2 0%, #cce8e2 55%, #eff8f5 100%)",
    color: "#17665c",
    border: "1px solid #9bcfc3",
    borderRadius: "8px",
    padding: "9px 16px",
    cursor: "pointer",
    fontWeight: 900,
    fontSize: "11px",
    boxShadow: "0 2px 5px rgba(23, 102, 92, 0.10)",
}}
        >
            + Add Client
        </button>
    </div>
</div>




           
{/* SERVICE FILTER */}

<div
    style={{
        display: "flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "14px",
        marginBottom: "10px",
        padding: "9px 16px",
        background: "linear-gradient(105deg, #a9d9d2 0%, #cce8e2 45%, #eff8f5 100%)",
        border: "1px solid #b9ddd4",
        borderRadius: "10px",
        boxShadow: "0 3px 7px rgba(23, 102, 92, 0.08)",
        boxSizing: "border-box"
    }}
>
    <label
        style={{
            fontSize: "11px",
            fontWeight: 900,
            color: "#17665c",
            whiteSpace: "nowrap",
            letterSpacing: "0.35px"
        }}
    >
        VIEW CLIENTS BY SERVICE
    </label>

    <OrbitzSelect
        value={selectedService}
        onChange={e => setSelectedService(e.target.value)}
        style={{
            ...fieldStyle,
            width: "260px",
            height: "38px",
            fontWeight: 700,
            fontSize: "12px",
            color: "#23466f",
            background: "#ffffff",
            border: "1px solid #b5cce8",
            borderRadius: "8px",
            padding: "7px 11px",
            boxSizing: "border-box"
        }}
    >
        {SERVICE_FILTERS.map(service => (
            <option key={service.value} value={service.value}>
                {service.label}
            </option>
        ))}
    </OrbitzSelect>
</div>





            {/* MAIN LIST */}


           {true && (



            <div
                style={{
                    background: "#fff",
                    border:
                        "1px solid #cbd4eb",
                    borderRadius: "10px",
                    overflow: "hidden"
                }}
            >

                
{/* LIST HEADER */}

<div
    style={{
        padding: "8px 16px",
        background: "linear-gradient(105deg, #a9d9d2 0%, #cce8e2 45%, #eff8f5 100%)",
        borderBottom: "1px solid #b9ddd4",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "12px",
        minHeight: "48px",
        boxSizing: "border-box",
    }}
>
    <div
        style={{
            fontSize: "14px",
            fontWeight: 900,
            color: "#17665c",
            textAlign: "left",
            letterSpacing: "0.1px",
        }}
    >
        {selectedService === "all"
            ? "All Clients — Complete Customer Database"
            : SERVICE_FILTERS.find(
                service => service.value === selectedService
            )?.label === "Travel Package"
                ? "Travel Package Clients"
                : `${SERVICE_FILTERS.find(
                    service => service.value === selectedService
                )?.label || "Clients"}`}
    </div>

    <input
        value={searchText}
        onChange={e => setSearchText(e.target.value)}
        placeholder="Search client, mobile, email..."
        style={{
            ...fieldStyle,
            width: "280px",
            height: "36px",
            padding: "7px 11px",
            border: "1px solid #b9ddd4",
            borderRadius: "8px",
            background: "#ffffff",
            color: "#23466f",
            fontSize: "12px",
            boxSizing: "border-box",
        }}
    />
</div>



                {/* TABLE HEADER */}

                {filteredClients.length >
                    0 && (
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "120px minmax(190px, 1.6fr) 135px minmax(170px, 1.4fr) 90px 110px 90px 180px",
                            gap: 0,
                            padding: "0 8px",
                            background: "linear-gradient(105deg, #253B70 0%, #394F89 52%, #5267A8 100%)",
                            borderBottom: "1px solid #263d75",
                            fontSize: "9px",
                            fontWeight: 900,
                            color: "#ffffff",
                            textTransform: "uppercase",
                            letterSpacing: "0.35px",
                            alignItems: "stretch",
                        }}
                    >
                        {[
                            "🪪  Client ID",
                            "👤  Client / Agency",
                            "📞  Mobile",
                            "✉️  Email",
                            "📚  Records",
                            "🏷️  Type",
                            "🟢  Status",
                            "⚙️  Action"
                        ].map((label, i) => (
                            <div key={label} style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: i === 1 || i === 3 ? "flex-start" : "center",
                                minHeight: "42px",
                                padding: "8px 9px",
                                borderRight: i === 7 ? "none" : "1px solid rgba(255,255,255,0.22)",
                                boxSizing: "border-box",
                                whiteSpace: "nowrap"
                            }}>{label}</div>
                        ))}
                    </div>
                )}


                {/* LIST */}

                {filteredClients.length ===
                0 ? (

                    <div
                        style={{
                            padding:
                                "55px 20px",
                            textAlign:
                                "center"
                        }}
                    >

                        <div
                            style={{
                                fontSize:
                                    "14px",
                                fontWeight:
                                    700,
                                color:
                                    "#334155",
                                marginBottom:
                                    "5px"
                            }}
                        >
                            No clients or agencies yet
                        </div>

                        <div
                            style={{
                                fontSize:
                                    "12px",
                                color:
                                    "#94a3b8"
                            }}
                        >
                            Click
                            {" "}
                            <strong>
                                + Add Client
                            </strong>
                            {" "}
                            to create the first record.
                        </div>

                    </div>

                ) : (

                    filteredClients.map(
                       (client, index) => (

                            <div
                                key={
                                    client.clientId
                                }
                                onClick={() =>
                                    setSelectedClient(
                                        client
                                    )
                                }
                                style={{
    display: "grid",
    gridTemplateColumns: "120px minmax(190px, 1.6fr) 135px minmax(170px, 1.4fr) 90px 110px 90px 180px",
    gap: 0,
    padding: "0 8px",
    minHeight: "62px",
    boxSizing: "border-box",
    borderBottom: "1px solid #d7def2",
    alignItems: "stretch",
    cursor: "pointer",
    background: index % 2 === 0
        ? "linear-gradient(100deg, #eaeffd 0%, #f5f7fc 100%)"
        : "linear-gradient(100deg, #ffffff 0%, #f3f5fb 100%)",
    transition: "background 0.2s ease",
}}
                            >

                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        minWidth: 0,
                                        padding: "10px 9px",
                                        borderRight: "1px solid #d8def0",
                                        boxSizing: "border-box",
                                        fontSize: "11px",
                                        color: "#344a78",
                                        fontWeight: 800
                                    }}
                                >
                                    {
                                        client.clientId
                                    }
                                </div>

                                <div
    style={{
        display: "flex",
        alignItems: "center",
        minWidth: 0,
        padding: "10px 12px",
        borderRight: "1px solid #d8def0",
        boxSizing: "border-box",
        fontSize: "12px",
        fontWeight: 900,
        color: "#172b52"
    }}
>
    {client.clientName}
</div>









                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        minWidth: 0,
                                        padding: "10px 9px",
                                        borderRight: "1px solid #d8def0",
                                        boxSizing: "border-box",
                                        fontSize: "11px",
                                        color: "#20365f",
                                        fontWeight: 800
                                    }}
                                >
                                    {
                                        client.mobile ||
                                        "—"
                                    }
                                </div>


<div
    style={{
        display: "flex",
        alignItems: "center",
        minWidth: 0,
        padding: "10px 10px",
        borderRight: "1px solid #d8def0",
        boxSizing: "border-box",
        fontSize: "11px",
        color: "#20365f",
        fontWeight: 700,
        overflowWrap: "anywhere"
    }}
>
    {client.email || "—"}
</div>

<div
    style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: 0,
        padding: "10px 8px",
        borderRight: "1px solid #d8def0",
        boxSizing: "border-box",
        fontSize: "12px",
        color: "#344a78",
        fontWeight: 900
    }}
>
    {serviceRecords.filter(record =>
        (record.clientDocId && record.clientDocId === client.id) ||
        (record.clientId && record.clientId === client.clientId)
    ).length + leads.filter(lead =>
        (lead.clientDocId && lead.clientDocId === client.id) ||
        (lead.clientId && lead.clientId === client.clientId)
    ).length}
</div>

                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        minWidth: 0,
                                        padding: "10px 9px",
                                        borderRight: "1px solid #d8def0",
                                        boxSizing: "border-box",
                                        fontSize: "11px",
                                        color: "#3d4f7a",
                                        fontWeight: 750
                                    }}
                                >
                                    {
                                        client.clientType
                                    }
                                </div>

                                <div style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    padding: "8px 7px",
                                    borderRight: "1px solid #d8def0",
                                    boxSizing: "border-box"
                                }}>
    <span
        style={{
            display: "inline-block",
            padding: "4px 10px",
            borderRadius: "8px",
            background: client.status === "Active"
                ? "#d9f7eb"
                : "#fff0f1",
            color: client.status === "Active"
                ? "#08764f"
                : "#b4233b",
            fontSize: "10px",
            fontWeight: 900,
            border: client.status === "Active"
                ? "1px solid #9ce7c8"
                : "1px solid #f5bdc6",
            whiteSpace: "nowrap",
        }}
    >
        {client.status}
    </span>
</div>

                                                                <div
                                    style={{
                                        display: "flex",
                                        gap: "5px",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        padding: "8px 7px",
                                        minWidth: 0,
                                        boxSizing: "border-box"
                                    }}
                                >


                                    {clientHistory.some(
    history =>
        history.clientDocId === client.id
) && (
    <button
        type="button"
        onClick={e => {
            e.stopPropagation();
            setSelectedClientHistory(client);
        }}
        style={{
            border: "1px solid #c4b5fd",
            background: "linear-gradient(135deg, #f5f3ff, #ede9fe)",
            color: "#6d28d9",
            borderRadius: "6px",
            padding: "6px 10px",
            cursor: "pointer",
            fontSize: "10px",
            fontWeight: 800,
            whiteSpace: "nowrap"
        }}
    >
        History
    </button>
)}

                                    <button
                                        type="button"
                                        onClick={e => {
                                            e.stopPropagation();
                                            openEditClient(
                                                client
                                            );
                                        }}
                                        style={{
    border: "1px solid #b5cce8",
    background: "linear-gradient(135deg, #e4efff, #d4e5fa)",
    color: "#164da5",
    borderRadius: "6px",
    padding: "6px 10px",
    cursor: "pointer",
    fontSize: "10px",
    fontWeight: 800,
    whiteSpace: "nowrap",
}}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        onClick={e => {
                                            e.stopPropagation();
                                            handleDeleteClient(
                                                client
                                            );
                                        }}
                                        style={{
    border: "1px solid #fecaca",
    background: "linear-gradient(135deg, #fff1f2, #ffe4e6)",
    color: "#be123c",
    borderRadius: "6px",
    padding: "6px 10px",
    cursor: "pointer",
    fontSize: "10px",
    fontWeight: 800,
    whiteSpace: "nowrap",
}}
                                    >
                                        Delete
                                    </button>

                                </div>

                            </div>

                        )
                    )

                )}

            </div>

)}




{/* CLIENT DETAILS DRAWER */}

           {selectedClient && (
   <ClientDetailsModal
    client={selectedClient}
    leads={leads.filter(lead =>
        (
            selectedClient.clientDocId &&
            lead.clientDocId ===
                selectedClient.clientDocId
        ) ||
        (
            selectedClient.clientId &&
            lead.clientId ===
                selectedClient.clientId
        )
    )}


        serviceRecords={serviceRecords.filter(record =>
        (
            selectedClient.id &&
            record.clientDocId === selectedClient.id
        ) ||
        (
            selectedClient.clientId &&
            record.clientId === selectedClient.clientId
        )
    )}


       quotations={quotations.filter(quotation => {
    if (!quotation) {
        return false;
    }

    const relatedLeads =
        leads.filter(lead =>
            (
                selectedClient.clientDocId &&
                lead.clientDocId ===
                    selectedClient.clientDocId
            ) ||
            (
                selectedClient.clientId &&
                lead.clientId ===
                    selectedClient.clientId
            )
        );

    const relatedLeadIds =
        relatedLeads.map(
            lead => lead.leadId
        );

    const relatedLeadDocIds =
        relatedLeads.map(
            lead => lead.id
        );

    return (
        (
            selectedClient.clientId &&
            quotation.clientId ===
                selectedClient.clientId
        ) ||
        (
            quotation.leadId &&
            relatedLeadIds.includes(
                quotation.leadId
            )
        ) ||
        (
            quotation.leadDocId &&
            relatedLeadDocIds.includes(
                quotation.leadDocId
            )
        )
    );
})}
    
    onClose={() =>
        setSelectedClient(null)
    }
    onEdit={client => {
        openEditClient(client);
    }}

   onOpenLead={lead => {
    setSelectedClient(null);
    onOpenLead(lead);
}}
   onOpenServiceRecord={record => {
    if (!record?.id || !onOpenServiceRecord) return;
    onOpenServiceRecord({ record, client: selectedClient });
}}


    onDelete={handleDeleteClient}
   

    onCreateLead={() => {
    setLeadFormData({
        source: "Direct Office",
        sourceDetail: "",
        leadTitle: "",
        name: selectedClient.clientName || "",
        mobile: selectedClient.mobile || "",
        email: selectedClient.email || "",
        destination: "",
        travelFrom: "",
        travelTo: "",
        adults: "",
        children: "",
        budget: "",
        assignedTo: "",
        status: "New",
        nextFollowUp: "",
        campaign: "",
        requirement: "",
        notes: ""
    });

    setShowLeadForm(true);
}}

 showDelete={true}

/>

)}


{showLeadForm && selectedClient && (
    <LeadForm
        formData={leadFormData}
        setFormData={setLeadFormData}
        handleChange={handleLeadFormChange}
        handleCreateLead={handleCreateLeadFromClient}
        saving={savingLead}
        onClose={() => {
            setShowLeadForm(false);
        }}
        cardStyle={{
            position: "fixed",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "calc(100vw - 48px)",
            maxWidth: "1100px",
            maxHeight: "90vh",
            overflowY: "auto",
            zIndex: 1100,
            background: "#ffffff",
            borderRadius: "12px",
            boxShadow:
                "0 24px 70px rgba(15, 23, 42, 0.22)"
        }}
    />
)}


            {/* ADD / EDIT DRAWER */}

            {editingClient && (
                <div
                    role="presentation"
                    onClick={() => setEditingClient(null)}
                    style={{
                        position: "fixed",
                        inset: 0,
                        zIndex: 9998,
                        display: "flex",
                        justifyContent: "flex-end",
                        background: "rgba(10, 25, 48, 0.48)",
                        backdropFilter: "blur(3px)",
                        WebkitBackdropFilter: "blur(3px)"
                    }}
                >
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={editingClient.clientId ? "Edit Client" : "Add Client"}
                    onClick={event => event.stopPropagation()}
                    style={{
                        position: "relative",
                        height: "100%",
                        width: "480px",
                        maxWidth: "min(94vw, 520px)",
                        background: "linear-gradient(180deg, #f8fbff 0%, #ffffff 28%)",
                        boxShadow: "-16px 0 48px rgba(8, 25, 54, 0.28)",
                        borderLeft: "1px solid #d5e1f0",
                        display: "flex",
                        flexDirection: "column",
                        overflow: "hidden"
                    }}
                >

                    <div
                        style={{
                            minHeight:
                                "76px",
                            padding:
                                "14px 22px",
                            display:
                                "flex",
                            alignItems:
                                "center",
                            justifyContent:
                                "space-between",
                            borderBottom:
                                "1px solid #d7e4f2",
                            background:
                                "linear-gradient(105deg, #17365f 0%, #315b91 58%, #7fc8c4 100%)",
                            color: "#ffffff",
                            boxShadow: "0 4px 14px rgba(23, 54, 95, 0.14)"
                        }}
                    >

                        <div
                            style={{
                                fontSize:
                                    "18px",
                                fontWeight:
                                    900,
                                color:
                                    "#ffffff",
                                letterSpacing: "0.1px"
                            }}
                        >
                            {
                                editingClient.clientId
                                    ? "Edit Client"
                                    : "Add Client"
                            }
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setEditingClient(
                                    null
                                )
                            }
                            style={{
                                width:
                                    "36px",
                                height:
                                    "36px",
                                border:
                                    "1px solid rgba(255,255,255,0.55)",
                                borderRadius:
                                    "10px",
                                background:
                                    "#ffffff",
                                color:
                                    "#17365f",
                                cursor:
                                    "pointer",
                                fontSize:
                                    "18px"
                            }}
                        >
                            ×
                        </button>

                    </div>


                    <div
                        style={{
                            flex: 1,
                            overflowY:
                                "auto",
                            padding:
                                "22px",
                            background: "#f7faff"
                        }}
                    >

                        <div
                            style={{
                                display:
                                    "flex",
                                flexDirection:
                                    "column",
                                gap:
                                    "12px"
                            }}
                        >

                            <div>
                                <label
                                    style={
                                        labelStyle
                                    }
                                >
                                    Client / Agency Name *
                                </label>

                                <input
                                    value={
                                        editingClient.clientName ||
                                        ""
                                    }
                                    onChange={e =>
                                        setEditingClient({
                                            ...editingClient,
                                            clientName:
                                                e.target.value
                                        })
                                    }
                                    placeholder="e.g. ABC Travels"
                                    style={
                                        fieldStyle
                                    }
                                />
                            </div>


                            <div>
                                <label
                                    style={
                                        labelStyle
                                    }
                                >
                                    Contact Person
                                </label>

                                <input
                                    value={
                                        editingClient.contactPerson ||
                                        ""
                                    }
                                    onChange={e =>
                                        setEditingClient({
                                            ...editingClient,
                                            contactPerson:
                                                e.target.value
                                        })
                                    }
                                    style={
                                        fieldStyle
                                    }
                                />
                            </div>


                            <div
                                style={{
                                    display:
                                        "grid",
                                    gridTemplateColumns:
                                        "1fr 1fr",
                                    gap:
                                        "16px"
                                }}
                            >

                                <div>
                                    <label
                                        style={
                                            labelStyle
                                        }
                                    >
                                        Mobile
                                    </label>

                                    <input
                                        value={
                                            editingClient.mobile ||
                                            ""
                                        }
                                        onChange={e =>
                                            setEditingClient({
                                                ...editingClient,
                                                mobile:
                                                    e.target.value
                                            })
                                        }
                                        style={
                                            fieldStyle
                                        }
                                    />
                                </div>

                                <div>
                                    <label
                                        style={
                                            labelStyle
                                        }
                                    >
                                        Email
                                    </label>

                                    <input
                                        type="email"
                                        value={
                                            editingClient.email ||
                                            ""
                                        }
                                        onChange={e =>
                                            setEditingClient({
                                                ...editingClient,
                                                email:
                                                    e.target.value
                                            })
                                        }
                                        style={
                                            fieldStyle
                                        }
                                    />
                                </div>

                            </div>


                            <div
                                style={{
                                    display:
                                        "grid",
                                    gridTemplateColumns:
                                        "1fr 1fr",
                                    gap:
                                        "12px"
                                }}
                            >

                                <div>
                                    <label
                                        style={
                                            labelStyle
                                        }
                                    >
                                        Client Type
                                    </label>

                                    <OrbitzSelect
                                        value={
                                            editingClient.clientType ||
                                            "Individual"
                                        }
                                        onChange={e =>
                                            setEditingClient({
                                                ...editingClient,
                                                clientType:
                                                    e.target.value
                                            })
                                        }
                                        style={
                                            fieldStyle
                                        }
                                    >
                                        {
                                            CLIENT_TYPES.map(
                                                type => (
                                                    <option
                                                        key={
                                                            type
                                                        }
                                                        value={
                                                            type
                                                        }
                                                    >
                                                        {
                                                            type
                                                        }
                                                    </option>
                                                )
                                            )
                                        }
                                    </OrbitzSelect>
                                </div>


                                <div>
                                    <label
                                        style={
                                            labelStyle
                                        }
                                    >
                                        Status
                                    </label>

                                    <OrbitzSelect
                                        value={
                                            editingClient.status ||
                                            "Active"
                                        }
                                        onChange={e =>
                                            setEditingClient({
                                                ...editingClient,
                                                status:
                                                    e.target.value
                                            })
                                        }
                                        style={
                                            fieldStyle
                                        }
                                    >
                                        {
                                            CLIENT_STATUSES.map(
                                                status => (
                                                    <option
                                                        key={
                                                            status
                                                        }
                                                        value={
                                                            status
                                                        }
                                                    >
                                                        {
                                                            status
                                                        }
                                                    </option>
                                                )
                                            )
                                        }
                                    </OrbitzSelect>
                                </div>

                            </div>


                            <div>
                                <label
                                    style={
                                        labelStyle
                                    }
                                >
                                    City
                                </label>

                                <input
                                    value={
                                        editingClient.city ||
                                        ""
                                    }
                                    onChange={e =>
                                        setEditingClient({
                                            ...editingClient,
                                            city:
                                                e.target.value
                                        })
                                    }
                                    style={
                                        fieldStyle
                                    }
                                />
                            </div>


                            <div>
                                <label
                                    style={
                                        labelStyle
                                    }
                                >
                                    Address
                                </label>

                                <textarea
                                    value={
                                        editingClient.address ||
                                        ""
                                    }
                                    onChange={e =>
                                        setEditingClient({
                                            ...editingClient,
                                            address:
                                                e.target.value
                                        })
                                    }
                                    rows={3}
                                    style={{
                                        ...fieldStyle,
                                        resize:
                                            "vertical"
                                    }}
                                />
                            </div>


                            <div>
                                <label
                                    style={
                                        labelStyle
                                    }
                                >
                                    Source
                                </label>

                                <input
                                    value={
                                        editingClient.source ||
                                        ""
                                    }
                                    onChange={e =>
                                        setEditingClient({
                                            ...editingClient,
                                            source:
                                                e.target.value
                                        })
                                    }
                                    placeholder="e.g. Lead, Referral, Direct Office"
                                    style={
                                        fieldStyle
                                    }
                                />
                            </div>


                            <div>
                                <label
                                    style={
                                        labelStyle
                                    }
                                >
                                    Notes
                                </label>

                                <textarea
                                    value={
                                        editingClient.notes ||
                                        ""
                                    }
                                    onChange={e =>
                                        setEditingClient({
                                            ...editingClient,
                                            notes:
                                                e.target.value
                                        })
                                    }
                                    rows={4}
                                    style={{
                                        ...fieldStyle,
                                        resize:
                                            "vertical"
                                    }}
                                />
                            </div>


                            <div
                                style={{
                                    display:
                                        "flex",
                                    justifyContent:
                                        "flex-end",
                                    gap:
                                        "8px",
                                    paddingTop:
                                        "16px",
                                    paddingBottom:
                                        "4px",
                                    marginTop: "4px",
                                    borderTop: "1px solid #e0e9f3"
                                }}
                            >

                                <button
                                    type="button"
                                    onClick={() =>
                                        setEditingClient(
                                            null
                                        )
                                    }
                                    style={{
                                        background:
                                            "#e8eef6",
                                        color:
                                            "#294766",
                                        border:
                                            "1px solid #d4dfeb",
                                        borderRadius:
                                            "9px",
                                        padding:
                                            "10px 18px",
                                        cursor:
                                            "pointer",
                                        fontWeight:
                                            700
                                    }}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    onClick={
                                        handleSaveClient
                                    }
                                    style={{
                                        background:
                                            "linear-gradient(105deg, #1769aa 0%, #138a83 100%)",
                                        color:
                                            "#fff",
                                        border:
                                            "1px solid #1769aa",
                                        borderRadius:
                                            "9px",
                                        padding:
                                            "10px 20px",
                                        cursor:
                                            "pointer",
                                        fontWeight:
                                            700
                                    }}
                                >
                                    Save Client
                                </button>

                            </div>

                        </div>

                    </div>

                </div>
                </div>
            )}


            {pendingClientUpdate && (
    <div
        style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.55)",
            zIndex: 2000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px"
        }}
    >
        <div
            style={{
                width: "650px",
                maxWidth: "100%",
                maxHeight: "85vh",
                overflowY: "auto",
                background: "#ffffff",
                borderRadius: "14px",
                padding: "24px",
                boxShadow: "0 15px 45px rgba(0,0,0,0.2)"
            }}
        >
            <h3 style={{ marginTop: 0, color: "#17365d" }}>
                Confirm Customer Details Update
            </h3>

            <p style={{ fontSize: "13px", color: "#64748b" }}>
                The following customer information has changed.
                Previous details will be preserved in Customer Change History.
            </p>

            <div style={{ overflowX: "auto" }}>
                <table style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "12px"
                }}>
                    <thead>
                        <tr style={{ background: "#f1f5f9" }}>
                            {["Field", "Previous Value", "New Value"].map(label => (
                                <th
                                    key={label}
                                    style={{
                                        padding: "11px",
                                        textAlign: "left",
                                        borderBottom: "1px solid #dbe3ea"
                                    }}
                                >
                                    {label}
                                </th>
                            ))}
                        </tr>
                    </thead>

                    <tbody>
                        {pendingClientUpdate.changedFields.map((field, index) => (
                            <tr key={field.field}>
                                <td style={{ padding: "11px", fontWeight: 700 }}>
                                    {field.field
                                        .replace(/([A-Z])/g, " $1")
                                        .replace(/^./, char => char.toUpperCase())}
                                </td>

                                <td style={{ padding: "11px", color: "#b45309" }}>
                                    {String(field.oldValue || "—")}
                                </td>

                                <td style={{ padding: "11px", color: "#15803d" }}>
                                    {String(field.newValue || "—")}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                marginTop: "22px"
            }}>
                <button
                    type="button"
                    onClick={() => setPendingClientUpdate(null)}
                    style={{
                        padding: "10px 17px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "8px",
                        background: "#ffffff",
                        cursor: "pointer",
                        fontWeight: 700
                    }}
                >
                    Cancel
                </button>

                {pendingClientUpdate.changedFields.some(field => field.field === "mobile") && (() => {
                    const linkedCount = leads.filter(lead =>
                        (pendingClientUpdate.client.id && lead.clientDocId === pendingClientUpdate.client.id) ||
                        (pendingClientUpdate.client.clientId && lead.clientId === pendingClientUpdate.client.clientId)
                    ).length;
                    return linkedCount > 0 ? (
                        <div style={{ width: "100%", marginRight: "auto", color: "#475569", fontSize: "12px", lineHeight: 1.5 }}>
                            <strong>{linkedCount} linked Lead(s) found.</strong> Choose whether the new mobile number should also be applied to those Leads.
                        </div>
                    ) : null;
                })()}

                <button
                    type="button"
                    disabled={savingClientUpdate}
                    onClick={() => handleConfirmClientUpdate(false)}
                    style={{
                        padding: "10px 17px",
                        border: "1px solid #0f766e",
                        borderRadius: "8px",
                        background: "#ffffff",
                        color: "#0f766e",
                        cursor: savingClientUpdate ? "not-allowed" : "pointer",
                        fontWeight: 700,
                        opacity: savingClientUpdate ? 0.6 : 1
                    }}
                >
                    Update Client Only
                </button>

                <button
                    type="button"
                    disabled={savingClientUpdate}
                    onClick={() => handleConfirmClientUpdate(true)}
                    style={{
                        padding: "10px 17px",
                        border: "none",
                        borderRadius: "8px",
                        background: "#0f766e",
                        color: "#ffffff",
                        cursor: savingClientUpdate ? "not-allowed" : "pointer",
                        fontWeight: 700,
                        opacity: savingClientUpdate ? 0.6 : 1
                    }}
                >
                    {savingClientUpdate ? "Updating..." : "Update Client & Linked Lead(s)"}
                </button>
            </div>
        </div>
    </div>
)}



{/* =====================================
    CUSTOMER HISTORY MODAL
===================================== */}

{selectedClientHistory && (

    <div
        onClick={() => setSelectedClientHistory(null)}
        style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.58)",
            backdropFilter: "blur(5px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
            padding: "20px"
        }}
    >

        <div
            onClick={e => e.stopPropagation()}
            style={{
                width: "100%",
maxWidth: "1050px",
maxHeight: "82vh",
                background: "#ffffff",
                borderRadius: "16px",
                overflow: "hidden",
                boxShadow: "0 25px 70px rgba(0,0,0,0.25)",
                display: "flex",
                flexDirection: "column"
            }}
        >

            {/* PREMIUM GRADIENT HEADER */}

            <div
                style={{
                    background: "linear-gradient(120deg, #064e3b, #0f766e, #14b8a6)",
                    padding: "22px 25px",
                    color: "#ffffff",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center"
                }}
            >

                <div>
                    <div style={{
                        fontSize: "18px",
                        fontWeight: 900
                    }}>
                        Customer History
                    </div>

                    <div style={{
                        fontSize: "12px",
                        opacity: 0.9,
                        marginTop: "5px"
                    }}>
                        {selectedClientHistory.clientName}
                        {" · "}
                        {selectedClientHistory.clientId}
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setSelectedClientHistory(null)}
                    style={{
                        border: "1px solid rgba(255,255,255,0.4)",
                        background: "rgba(255,255,255,0.15)",
                        color: "#ffffff",
                        borderRadius: "8px",
                        width: "34px",
                        height: "34px",
                        cursor: "pointer",
                        fontSize: "19px",
                        fontWeight: 700
                    }}
                >
                    ×
                </button>

            </div>

            {/* HISTORY CONTENT */}

            <div style={{
                padding: "22px",
                overflowY: "auto",
                flex: 1
            }}>

                {selectedHistoryRecords.length === 0 ? (

                    <div style={{
                        textAlign: "center",
                        padding: "35px",
                        color: "#64748b"
                    }}>
                        No customer history available.
                    </div>

                ) : (

                    selectedHistoryRecords.map(history => (

                        <div
                            key={history.id}
                            style={{
    border: "1px solid #dbeafe",
    borderRadius: "10px",
    padding: "11px 15px",
    marginBottom: "9px",
    background: "linear-gradient(135deg, #ffffff, #f8fbff)"
}}
                        >

                            <div style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: "10px",
                                flexWrap: "wrap",
                                marginBottom: "12px"
                            }}>

                                <div style={{
                                    fontSize: "12px",
                                    fontWeight: 800,
                                    color: "#0f766e"
                                }}>
                                    {history.changedAt?.toDate
                                        ? history.changedAt.toDate().toLocaleString("en-IN")
                                        : new Date(history.changedAt).toLocaleString("en-IN")}
                                </div>

                                {userProfile?.role === "admin" && (

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setHistoryToDelete(history)
                                        }
                                        style={{
                                            border: "1px solid #fecaca",
                                            background: "#fff1f2",
                                            color: "#be123c",
                                            borderRadius: "6px",
                                            padding: "5px 9px",
                                            cursor: "pointer",
                                            fontSize: "10px",
                                            fontWeight: 800
                                        }}
                                    >
                                        Delete History
                                    </button>

                                )}

                            </div>

                            {history.changedFields?.map((field, index) => (

                                <div
                                    key={index}
                                    style={{
                                        marginBottom: "12px"
                                    }}
                                >

                                    <div style={{
                                        fontSize: "12px",
                                        fontWeight: 800,
                                        color: "#334155",
                                        marginBottom: "7px",
                                        textTransform: "capitalize"
                                    }}>
                                        {field.field}
                                    </div>

                                    <div style={{
                                        display: "grid",
                                        gridTemplateColumns: "1fr 1fr",
                                        gap: "10px"
                                    }}>

                                        <div style={{
                                            padding: "7px 10px",
                                            background: "#fff1f2",
                                            borderRadius: "7px",
                                            fontSize: "11px",
                                            color: "#9f1239",
                                            overflowWrap: "anywhere"
                                        }}>
                                            <div style={{
                                                fontSize: "8px",
                                                fontWeight: 800,
                                                marginBottom: "3px"
                                            }}>
                                                PREVIOUS VALUE
                                            </div>
                                            {String(field.oldValue ?? "—")}
                                        </div>

                                        <div style={{
                                            padding: "7px 10px",
                                            background: "#ecfdf5",
                                            borderRadius: "7px",
                                            fontSize: "11px",
                                            color: "#047857",
                                            overflowWrap: "anywhere"
                                        }}>
                                            <div style={{
                                                fontSize: "8px",
                                                fontWeight: 800,
                                                marginBottom: "3px"
                                            }}>
                                                UPDATED VALUE
                                            </div>
                                            {String(field.newValue ?? "—")}
                                        </div>

                                    </div>

                                </div>

                            ))}

                            <div style={{
                                borderTop: "1px solid #e2e8f0",
                                paddingTop: "9px",
                                marginTop: "9px",
                                fontSize: "10px",
                                color: "#64748b"
                            }}>
                                Changed by:{" "}
                                <strong>
                                    {history.changedBy?.username || "Unknown"}
                                </strong>
                                {" · "}
                                {history.changedBy?.role || "Unknown"}
                            </div>

                        </div>

                    ))

                )}

            </div>

            {/* FOOTER */}

            <div style={{
                padding: "13px 22px",
                borderTop: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "flex-end"
            }}>
                <button
                    type="button"
                    onClick={() => setSelectedClientHistory(null)}
                    style={{
                        padding: "9px 18px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "8px",
                        background: "#ffffff",
                        color: "#334155",
                        cursor: "pointer",
                        fontWeight: 800
                    }}
                >
                    Close
                </button>
            </div>

        </div>

    </div>

)}


{/* HISTORY DELETE CONFIRMATION */}

{historyToDelete && (

    <div
        style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 11000,
            padding: "20px"
        }}
    >

        <div
            style={{
                width: "100%",
                maxWidth: "420px",
                background: "#ffffff",
                borderRadius: "14px",
                overflow: "hidden",
                boxShadow: "0 20px 60px rgba(0,0,0,0.25)"
            }}
        >

            <div
                style={{
                    background: "linear-gradient(120deg, #064e3b, #0f766e, #14b8a6)",
                    padding: "17px 20px",
                    color: "#ffffff",
                    fontSize: "16px",
                    fontWeight: 900
                }}
            >
                Delete Customer History
            </div>

            <div style={{
                padding: "22px",
                fontSize: "13px",
                color: "#475569",
                lineHeight: 1.6
            }}>
                Are you sure you want to permanently delete this history record?

                <div style={{
                    marginTop: "12px",
                    padding: "10px",
                    background: "#fff1f2",
                    borderRadius: "8px",
                    color: "#9f1239",
                    fontSize: "11px"
                }}>
                    This action cannot be undone. The customer record and service transactions will remain unchanged.
                </div>
            </div>

            <div style={{
                padding: "13px 20px",
                display: "flex",
                justifyContent: "flex-end",
                gap: "9px",
                borderTop: "1px solid #e2e8f0"
            }}>

                <button
                    type="button"
                    onClick={() => setHistoryToDelete(null)}
                    disabled={isDeletingHistory}
                    style={{
                        padding: "9px 15px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "7px",
                        background: "#ffffff",
                        cursor: "pointer",
                        fontWeight: 700
                    }}
                >
                    Cancel
                </button>

                <button
                    type="button"
                    disabled={isDeletingHistory}
                    onClick={async () => {

    if (
        userProfile?.role !== "admin" ||
        userProfile?.status !== "active"
    ) {
        alert("Only an active Admin can delete customer history.");
        return;
    }

    try {
        setIsDeletingHistory(true);

        await deleteClientHistoryRecord(
            historyToDelete.id
        );

        // Refresh history from Firestore
        const updatedHistory =
            await getClientChangeHistory();

        setClientHistory(updatedHistory);

        setHistoryToDelete(null);

        // Close history modal if no records remain
        const remainingHistory =
            updatedHistory.filter(
                history =>
                    history.clientDocId ===
                    selectedClientHistory?.id
            );

        if (remainingHistory.length === 0) {
            setSelectedClientHistory(null);
        }

        alert("Customer history deleted successfully.");

    } catch (error) {

        console.error(
            "History deletion failed:",
            error
        );

        alert(
            "Unable to delete customer history. Please try again."
        );

    } finally {
        setIsDeletingHistory(false);
    }
}}

                    style={{
                        padding: "9px 15px",
                        border: "none",
                        borderRadius: "7px",
                        background: "#be123c",
                        color: "#ffffff",
                        cursor: "pointer",
                        fontWeight: 800
                    }}
                >
                    {isDeletingHistory ? "Deleting..." : "Delete Permanently"}
                </button>

            </div>

        </div>

    </div>

)}



        </div>
    );
}