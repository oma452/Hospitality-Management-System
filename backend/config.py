import pyodbc
from db import get_sql_connection_string

def get_connection():
    return pyodbc.connect(get_sql_connection_string())
