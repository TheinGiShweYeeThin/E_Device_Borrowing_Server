const mysql = require('mysql2');

const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'project',
  port: 3300 // when u test this, remove if your port is not in 3300, i use this coz my sql default port is 3300
});

connection.connect((err) => {
  if (err) {
    console.error('Database connection failed: ', err.message);
    return;
  }
  console.log('Connected to MySQL database: project');
});

module.exports = connection;