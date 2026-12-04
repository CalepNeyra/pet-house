# Modelo entidad-relación

```mermaid
erDiagram
    USER ||--o{ PET : posee
    USER ||--o| VET_PROFILE : tiene
    VET_PROFILE ||--o{ SLOT : ofrece
    SLOT ||--o{ APPOINTMENT : conserva
    PET ||--o{ APPOINTMENT : recibe
    SERVICE ||--o{ APPOINTMENT : clasifica
    APPOINTMENT ||--o| CLINICAL_RECORD : documenta
    CLINICAL_RECORD ||--o{ VACCINATION : incluye

    USER {
        string id PK
        string email UK
        enum role
        boolean active
        string passwordHash
    }
    VET_PROFILE {
        string id PK
        string userId FK,UK
        string specialty
    }
    PET {
        string id PK
        string ownerId FK
        enum species
        date birthDate
        boolean active
    }
    SLOT {
        string id PK
        string vetId FK
        timestamptz startsAt
        boolean active
    }
    SERVICE {
        string id PK
        string name UK
        int priceCents
        boolean active
    }
    APPOINTMENT {
        string id PK
        string petId FK
        string serviceId FK
        string slotId FK
        enum status
    }
    CLINICAL_RECORD {
        string id PK
        string appointmentId FK,UK
        string diagnosis
        string treatment
        string notes
        boolean published
    }
    VACCINATION {
        string id PK
        string recordId FK
        string name
        string batch
        date appliedOn
        date nextDueOn
    }
```

El esquema Prisma y la migración SQL viven en `api/prisma/`. El turno es único por veterinario e instante. La migración exige alineación a la media hora y precios no negativos. El índice parcial de citas permite varias canceladas para un turno y reserva su uso a una única cita en estado `BOOKED` o `COMPLETED`. La transacción de reservas también impide solapar dos citas de una mascota en la misma media hora, incluso con veterinarios distintos.

Las relaciones conservan el historial cuando se archivan mascotas o se desactivan usuarios, servicios y turnos. Una mascota con citas pendientes debe resolverlas antes de archivarse. Los nombres y precios de servicios se administran en el catálogo, por lo que las citas muestran el nombre vigente del servicio.
