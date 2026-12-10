//+------------------------------------------------------------------+
//| OPR_RobotLog.mqh |
//| Envoie les messages utiles du robot (analyse, ordres, sorties, |
//| filtres, erreurs) vers l'onglet "Messages" du dashboard client. |
//| |
//| Utilisation dans l'EA : |
//| #include "OPR_RobotLog.mqh" (après LicenseKey / Heartbeat) |
//| RobotLogAdd(niveau, categorie, titre, message); -> met en file |
//| RobotLogFlush(); -> à appeler dans OnTick et |
//| OnTimer (envoi groupé) |
//| RobotLogFlush(true); -> dans OnDeinit (envoi final) |
//| |
//| Niveaux : "info", "trade", "warn", "error" |
//| Rien n'est envoyé dans le testeur de stratégie. |
//+------------------------------------------------------------------+
#property strict

string RobotLogUrl = "https://qryptonedge.com/api/v1/robot/logs";

#define RL_MAX_QUEUE 100 // messages gardés en mémoire au maximum
#define RL_BATCH 20 // messages envoyés par requête
#define RL_SEND_EVERY_MS 20000 // délai minimum entre deux envois (20 s)

string g_rlLevel[];
string g_rlCat[];
string g_rlTitle[];
string g_rlMsg[];

ulong g_rlNextTry = 0;
int g_rlFailStreak = 0;

//+------------------------------------------------------------------+
//| Échappe un texte pour le mettre dans un JSON |
//+------------------------------------------------------------------+
string RLEscape(string s)
  {
   string out = "";
   int n = StringLen(s);
   for(int i = 0; i < n; i++)
     {
      ushort c = StringGetCharacter(s, i);
      if(c == '\\') out += "\\\\";
      else if(c == '"') out += "\\\"";
      else if(c == '\n') out += "\\n";
      else if(c == '\r') { }
      else if(c == '\t') out += " ";
      else if(c < 32) { }
      else out += ShortToString(c);
     }
   return out;
  }

//+------------------------------------------------------------------+
//| Met un message en file d'attente (n'envoie rien tout de suite) |
//+------------------------------------------------------------------+
void RobotLogAdd(string level, string category, string title, string message)
  {
   if(MQLInfoInteger(MQL_TESTER)) return;
   if(StringLen(message) == 0) return;

   int n = ArraySize(g_rlMsg);
   if(n >= RL_MAX_QUEUE)
     {
      // File pleine (site injoignable) : on supprime les plus anciens
      int drop = n - RL_MAX_QUEUE + 1;
      ArrayRemove(g_rlLevel, 0, drop);
      ArrayRemove(g_rlCat, 0, drop);
      ArrayRemove(g_rlTitle, 0, drop);
      ArrayRemove(g_rlMsg, 0, drop);
      n = ArraySize(g_rlMsg);
     }

   ArrayResize(g_rlLevel, n + 1);
   ArrayResize(g_rlCat, n + 1);
   ArrayResize(g_rlTitle, n + 1);
   ArrayResize(g_rlMsg, n + 1);
   g_rlLevel[n] = level;
   g_rlCat[n] = category;
   g_rlTitle[n] = title;
   g_rlMsg[n] = message;
  }

//+------------------------------------------------------------------+
//| Envoie la file d'attente (groupé, limité à 1 envoi / 20 s) |
//+------------------------------------------------------------------+
void RobotLogFlush(bool force = false)
  {
   if(MQLInfoInteger(MQL_TESTER)) return;

   int total = ArraySize(g_rlMsg);
   if(total == 0) return;
   if(StringLen(LicenseKey) == 0) return;

   ulong now = GetTickCount64();
   if(!force && now < g_rlNextTry) return;

   int n = (total < RL_BATCH) ? total : RL_BATCH;

   string items = "";
   for(int i = 0; i < n; i++)
     {
      if(i > 0) items += ",";
      items += StringFormat(
         "{\"level\":\"%s\",\"category\":\"%s\",\"title\":\"%s\",\"message\":\"%s\"}",
         RLEscape(g_rlLevel[i]), RLEscape(g_rlCat[i]), RLEscape(g_rlTitle[i]), RLEscape(g_rlMsg[i]));
     }

   string json = StringFormat(
      "{\"license_key\":\"%s\",\"account_login\":\"%I64d\",\"messages\":[%s]}",
      LicenseKey, AccountInfoInteger(ACCOUNT_LOGIN), items);

   char post[];
   char result[];
   string resultHeaders;
   string headers = "Content-Type: application/json; charset=utf-8\r\n";

   int len = StringToCharArray(json, post, 0, WHOLE_ARRAY, CP_UTF8);
   if(len > 0) ArrayResize(post, len - 1); // retire le zéro final

   ResetLastError();
   int res = WebRequest("POST", RobotLogUrl, headers, 3000, post, result, resultHeaders);

   if(res == 200)
     {
      ArrayRemove(g_rlLevel, 0, n);
      ArrayRemove(g_rlCat, 0, n);
      ArrayRemove(g_rlTitle, 0, n);
      ArrayRemove(g_rlMsg, 0, n);
      g_rlFailStreak = 0;
      g_rlNextTry = GetTickCount64() + RL_SEND_EVERY_MS;
      return;
     }

   g_rlFailStreak++;

   // Refus définitif du serveur (licence invalide, données refusées) : on abandonne ce paquet
   if(res == 400 || res == 403)
     {
      ArrayRemove(g_rlLevel, 0, n);
      ArrayRemove(g_rlCat, 0, n);
      ArrayRemove(g_rlTitle, 0, n);
      ArrayRemove(g_rlMsg, 0, n);
     }

   if(g_rlFailStreak == 1)
      PrintFormat("Qrypton: envoi des messages impossible (code %d). Nouvel essai automatique.", res == -1 ? GetLastError() : res);

   // Pause progressive : 40 s, 60 s... jusqu'à 5 min
   ulong wait = (ulong)(20000 * (g_rlFailStreak + 1));
   if(wait > 300000) wait = 300000;
   g_rlNextTry = GetTickCount64() + wait;
  }
