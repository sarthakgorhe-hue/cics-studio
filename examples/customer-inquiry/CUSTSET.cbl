       IDENTIFICATION DIVISION.
       PROGRAM-ID. CSTDEMO.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       COPY DFHAID.
       COPY CUSTSET.
       01  WS-STATE PIC X VALUE "1".
       01  WS-RESP PIC S9(8) COMP.
       PROCEDURE DIVISION.
      * Register your transaction and replace the sample logic.
           IF EIBCALEN > 0
              IF EIBAID = DFHPF3 OR DFHPF12
                 EXEC CICS RETURN END-EXEC
              END-IF
              MOVE LOW-VALUES TO CUSTINQI
              EXEC CICS RECEIVE MAP("CUSTINQ")
                   MAPSET("CUSTSET") INTO(CUSTINQI)
                   RESP(WS-RESP) END-EXEC
              IF WS-RESP NOT = DFHRESP(NORMAL) AND
                 WS-RESP NOT = DFHRESP(MAPFAIL)
                 EXEC CICS RETURN END-EXEC
              END-IF
      *       Validate and save inputs before clearing the area.
           END-IF
           MOVE LOW-VALUES TO CUSTINQO
      *    Populate output fields here.
           EXEC CICS SEND MAP("CUSTINQ")
                MAPSET("CUSTSET") FROM(CUSTINQO)
                ERASE FREEKB END-EXEC
           EXEC CICS RETURN TRANSID(EIBTRNID)
                COMMAREA(WS-STATE) LENGTH(1) END-EXEC.
