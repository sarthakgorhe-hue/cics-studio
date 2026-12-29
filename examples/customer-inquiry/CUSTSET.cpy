      * CUSTSET - UNALIGNED INOUT / STORAGE=AUTO / TIOAPFX=YES
      * VERIFY AGAINST THE DFHMAPS SYMBOLIC OUTPUT BEFORE USE.
       01  CUSTINQI.
           02  FILLER        PIC X(12).
           02  SCRDATEL      PIC S9(4) COMP.
           02  SCRDATEF      PIC X.
           02  FILLER REDEFINES SCRDATEF.
               03  SCRDATEA  PIC X.
           02  SCRDATEI      PIC X(10).
           02  CUSTIDL       PIC S9(4) COMP.
           02  CUSTIDF       PIC X.
           02  FILLER REDEFINES CUSTIDF.
               03  CUSTIDA   PIC X.
           02  CUSTIDI       PIC X(10).
           02  FNAMEL        PIC S9(4) COMP.
           02  FNAMEF        PIC X.
           02  FILLER REDEFINES FNAMEF.
               03  FNAMEA    PIC X.
           02  FNAMEI        PIC X(20).
           02  LNAMEL        PIC S9(4) COMP.
           02  LNAMEF        PIC X.
           02  FILLER REDEFINES LNAMEF.
               03  LNAMEA    PIC X.
           02  LNAMEI        PIC X(16).
           02  DOBL          PIC S9(4) COMP.
           02  DOBF          PIC X.
           02  FILLER REDEFINES DOBF.
               03  DOBA      PIC X.
           02  DOBI          PIC X(10).
           02  STATUSL       PIC S9(4) COMP.
           02  STATUSF       PIC X.
           02  FILLER REDEFINES STATUSF.
               03  STATUSA   PIC X.
           02  STATUSI       PIC X(12).
           02  ACCTYPEL      PIC S9(4) COMP.
           02  ACCTYPEF      PIC X.
           02  FILLER REDEFINES ACCTYPEF.
               03  ACCTYPEA  PIC X.
           02  ACCTYPEI      PIC X(16).
           02  SINCEL        PIC S9(4) COMP.
           02  SINCEF        PIC X.
           02  FILLER REDEFINES SINCEF.
               03  SINCEA    PIC X.
           02  SINCEI        PIC X(10).
           02  ADDRESSL      PIC S9(4) COMP.
           02  ADDRESSF      PIC X.
           02  FILLER REDEFINES ADDRESSF.
               03  ADDRESSA  PIC X.
           02  ADDRESSI      PIC X(48).
           02  CITYL         PIC S9(4) COMP.
           02  CITYF         PIC X.
           02  FILLER REDEFINES CITYF.
               03  CITYA     PIC X.
           02  CITYI         PIC X(20).
           02  STATEL        PIC S9(4) COMP.
           02  STATEF        PIC X.
           02  FILLER REDEFINES STATEF.
               03  STATEA    PIC X.
           02  STATEI        PIC X(2).
           02  PHONEL        PIC S9(4) COMP.
           02  PHONEF        PIC X.
           02  FILLER REDEFINES PHONEF.
               03  PHONEA    PIC X.
           02  PHONEI        PIC X(18).
           02  ZIPCODEL      PIC S9(4) COMP.
           02  ZIPCODEF      PIC X.
           02  FILLER REDEFINES ZIPCODEF.
               03  ZIPCODEA  PIC X.
           02  ZIPCODEI      PIC X(10).
           02  EMAILL        PIC S9(4) COMP.
           02  EMAILF        PIC X.
           02  FILLER REDEFINES EMAILF.
               03  EMAILA    PIC X.
           02  EMAILI        PIC X(48).
           02  MESSAGEL      PIC S9(4) COMP.
           02  MESSAGEF      PIC X.
           02  FILLER REDEFINES MESSAGEF.
               03  MESSAGEA  PIC X.
           02  MESSAGEI      PIC X(70).
       01  CUSTINQO REDEFINES CUSTINQI.
           02  FILLER        PIC X(12).
           02  FILLER        PIC X(3).
           02  SCRDATEO      PIC X(10).
           02  FILLER        PIC X(3).
           02  CUSTIDO       PIC X(10).
           02  FILLER        PIC X(3).
           02  FNAMEO        PIC X(20).
           02  FILLER        PIC X(3).
           02  LNAMEO        PIC X(16).
           02  FILLER        PIC X(3).
           02  DOBO          PIC X(10).
           02  FILLER        PIC X(3).
           02  STATUSO       PIC X(12).
           02  FILLER        PIC X(3).
           02  ACCTYPEO      PIC X(16).
           02  FILLER        PIC X(3).
           02  SINCEO        PIC X(10).
           02  FILLER        PIC X(3).
           02  ADDRESSO      PIC X(48).
           02  FILLER        PIC X(3).
           02  CITYO         PIC X(20).
           02  FILLER        PIC X(3).
           02  STATEO        PIC X(2).
           02  FILLER        PIC X(3).
           02  PHONEO        PIC X(18).
           02  FILLER        PIC X(3).
           02  ZIPCODEO      PIC X(10).
           02  FILLER        PIC X(3).
           02  EMAILO        PIC X(48).
           02  FILLER        PIC X(3).
           02  MESSAGEO      PIC X(70).
