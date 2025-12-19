from keyvault import get_secret
import pyodbc

def get_sql_connection_string():
    server = get_secret("db-server")
    database = get_secret("db-name")
    username = get_secret("db-username")
    password = get_secret("db-password")

    return (
        "Driver={ODBC Driver 17 for SQL Server};"
        f"Server={server};"
        f"Database={database};"
        f"Uid={username};"
        f"Pwd={password};"
        "Encrypt=yes;"
        "TrustServerCertificate=no;"
    )

def get_connection():
    conn_str = get_sql_connection_string()
    return pyodbc.connect(conn_str)
