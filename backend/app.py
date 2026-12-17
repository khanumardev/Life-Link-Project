from flask import Flask, request, jsonify
from flask_cors import CORS
from models import db, Donor, BloodRequest, DonationPledge
from config import Config
import uuid
from datetime import datetime
from sqlalchemy import case

app = Flask(__name__)
app.config.from_object(Config)
CORS(app)
db.init_app(app)

with app.app_context():
    db.create_all()

    try:
        db.session.execute(db.text('ALTER TABLE blood_requests ADD COLUMN urgency VARCHAR(20) DEFAULT "normal"'))
        db.session.commit()
    except Exception:
        db.session.rollback()

    try:
        db.session.execute(db.text('ALTER TABLE donors ADD COLUMN last_donation_date DATETIME'))
        db.session.commit()
    except Exception:
        db.session.rollback()

    try:
        db.session.execute(db.text("UPDATE blood_requests SET status = 'pending' WHERE status = 'active'"))
        db.session.commit()
    except Exception:
        db.session.rollback()

    if Donor.query.count() == 0:
        demo_donors = [
            ('D1', 'Ahmed Raza', 'O+', 'Gulshan-e-Iqbal, Karachi', '+92 321 1234567', True),
            ('D2', 'Fatima Akhtar', 'A-', 'Gulberg, Lahore', '+92 300 9876543', True),
            ('D3', 'Bilal Hassan', 'B+', 'F-10 Markaz, Islamabad', '+92 345 5678901', False),
            ('D4', 'Sana Mahmood', 'AB+', 'DHA Phase 2, Karachi', '+92 333 4455667', True),
            ('D5', 'Usman Chaudhry', 'O-', 'Cantt, Rawalpindi', '+92 310 7788990', True),
            ('D6', 'Zara Tariq', 'A+', 'Johar Town, Lahore', '+92 322 3344556', True),
            ('D7', 'Hamza Ali', 'B-', 'PECHS, Karachi', '+92 334 6677889', True)
        ]
        for donor_data in demo_donors:
            donor = Donor(
                donor_id=donor_data[0],
                full_name=donor_data[1],
                blood_group=donor_data[2],
                address=donor_data[3],
                contact=donor_data[4],
                available=donor_data[5]
            )
            db.session.add(donor)
        db.session.commit()

    if BloodRequest.query.count() == 0:
        demo_requests = [
            ('R1', 'O-', '3 units', 'Shifa International Hospital', 'Islamabad', '+92 51 1234567', 'pending', 'critical'),
            ('R2', 'A+', '2 units', 'Jinnah Hospital', 'Lahore', '+92 42 99231234', 'pending', 'urgent'),
            ('R3', 'B+', '4 units', 'Aga Khan University Hospital', 'Karachi', '+92 21 12345678', 'pending', 'normal'),
            ('R4', 'AB+', '2 units', 'Holy Family Hospital', 'Rawalpindi', '+92 51 1234567', 'pending', 'urgent')
        ]
        for req_data in demo_requests:
            blood_request = BloodRequest(
                request_id=req_data[0],
                required_blood_group=req_data[1],
                quantity=req_data[2],
                hospital=req_data[3],
                location=req_data[4],
                contact=req_data[5],
                status=req_data[6],
                urgency=req_data[7]
            )
            db.session.add(blood_request)
        db.session.commit()

@app.route('/api/donors', methods=['GET'])
def get_donors():
    blood_group = request.args.get('bloodGroup')
    location = request.args.get('location')
    query = Donor.query.filter_by(available=True)

    if blood_group:
        query = query.filter_by(blood_group=blood_group)
    if location:
        query = query.filter(Donor.address.ilike(f'%{location}%'))

    donors = query.all()
    donors = [d for d in donors if d.is_eligible()]
    return jsonify([donor.to_dict() for donor in donors]), 200

@app.route('/api/donors', methods=['POST'])
def register_donor():
    data = request.json

    donor_id = f"D{datetime.now().strftime('%Y%m%d%H%M%S')}{uuid.uuid4().hex[:4]}"

    donor = Donor(
        donor_id=donor_id,
        full_name=data['fullName'],
        blood_group=data['bloodGroup'],
        address=data['address'],
        contact=data['contact'],
        available=data.get('available', True)
    )

    db.session.add(donor)
    db.session.commit()

    return jsonify({'message': 'Donor registered successfully!', 'donor': donor.to_dict()}), 201

@app.route('/api/blood-requests', methods=['GET'])
def get_blood_requests():
    urgency_order = case(
        (BloodRequest.urgency == 'critical', 1),
        (BloodRequest.urgency == 'urgent', 2),
        (BloodRequest.urgency == 'normal', 3),
        else_=4
    )
    requests = BloodRequest.query.filter(BloodRequest.status != 'cancelled').order_by(urgency_order, BloodRequest.created_at.desc()).all()
    return jsonify([req.to_dict() for req in requests]), 200

@app.route('/api/blood-requests', methods=['POST'])
def create_blood_request():
    data = request.json

    request_id = f"R{datetime.now().strftime('%Y%m%d%H%M%S')}{uuid.uuid4().hex[:4]}"

    blood_request = BloodRequest(
        request_id=request_id,
        required_blood_group=data['requiredBloodGroup'],
        quantity=data['quantity'],
        hospital=data['hospital'],
        location=data['location'],
        contact=data['contact'],
        status='pending',
        urgency=data.get('urgency', 'normal')
    )

    db.session.add(blood_request)
    db.session.commit()

    return jsonify({'message': 'Blood request posted successfully!', 'request': blood_request.to_dict()}), 201

@app.route('/api/donors/<donor_id>/availability', methods=['PATCH'])
def update_donor_availability(donor_id):
    data = request.json
    donor = Donor.query.filter_by(donor_id=donor_id).first_or_404()
    donor.available = data.get('available', donor.available)
    db.session.commit()
    return jsonify({'message': 'Availability updated successfully!', 'donor': donor.to_dict()}), 200

@app.route('/api/donors/<donor_id>/donation', methods=['POST'])
def record_donation(donor_id):
    from datetime import datetime
    data = request.json or {}
    donor = Donor.query.filter_by(donor_id=donor_id).first()
    if not donor:
        return jsonify({'error': 'Donor not found'}), 404

    if data.get('donation_date'):
        try:
            donor.last_donation_date = datetime.fromisoformat(data['donation_date'])
        except:
            donor.last_donation_date = datetime.utcnow()
    else:
        donor.last_donation_date = datetime.utcnow()

    donor.available = False
    db.session.commit()
    return jsonify({
        'message': 'Donation recorded successfully!',
        'donor': donor.to_dict()
    }), 200

@app.route('/api/blood-requests/<request_id>/status', methods=['PATCH'])
def update_request_status(request_id):
    data = request.json or {}
    new_status = data.get('status')
    valid_statuses = ['pending', 'in_progress', 'fulfilled', 'cancelled']
    if new_status not in valid_statuses:
        return jsonify({'error': 'Invalid status'}), 400

    req = BloodRequest.query.filter_by(request_id=request_id).first()
    if not req:
        return jsonify({'error': 'Request not found'}), 404

    current = req.status
    valid_transitions = {
        'pending': ['in_progress', 'cancelled'],
        'in_progress': ['fulfilled', 'cancelled'],
        'fulfilled': [],
        'cancelled': []
    }
    if new_status not in valid_transitions.get(current, []):
        return jsonify({'error': f'Cannot change from {current} to {new_status}'}), 400

    req.status = new_status
    db.session.commit()
    return jsonify({'message': 'Status updated!', 'request': req.to_dict()}), 200

@app.route('/api/blood-requests/<request_id>/pledge', methods=['POST'])
def pledge_to_donate(request_id):
    data = request.json or {}
    donor_id = data.get('donor_id')
    if not donor_id:
        return jsonify({'error': 'Donor ID required'}), 400

    req = BloodRequest.query.filter_by(request_id=request_id).first()
    if not req:
        return jsonify({'error': 'Request not found'}), 404

    donor = Donor.query.filter_by(donor_id=donor_id).first()
    if not donor:
        return jsonify({'error': 'Donor not found. Please check your Donor ID.'}), 404

    existing = DonationPledge.query.filter_by(request_id=request_id, donor_id=donor_id).first()
    if existing:
        return jsonify({'error': 'You have already pledged for this request'}), 400

    pledge_id = f"P{datetime.now().strftime('%Y%m%d%H%M%S')}{uuid.uuid4().hex[:4]}"
    pledge = DonationPledge(
        pledge_id=pledge_id,
        request_id=request_id,
        donor_id=donor_id,
        status='pledged'
    )
    db.session.add(pledge)

    if req.status == 'pending':
        req.status = 'in_progress'

    db.session.commit()
    return jsonify({'message': 'Thank you for pledging!', 'pledge': pledge.to_dict()}), 201

@app.route('/api/blood-requests/<request_id>/pledges', methods=['GET'])
def get_request_pledges(request_id):
    pledges = DonationPledge.query.filter_by(request_id=request_id).all()
    result = []
    for p in pledges:
        p_dict = p.to_dict()
        donor = Donor.query.filter_by(donor_id=p.donor_id).first()
        if donor:
            p_dict['donorName'] = donor.full_name
            p_dict['donorContact'] = donor.contact
        result.append(p_dict)
    return jsonify(result), 200

@app.route('/api/donors/<donor_id>/pledges', methods=['GET'])
def get_donor_pledges(donor_id):
    pledges = DonationPledge.query.filter_by(donor_id=donor_id).all()
    result = []
    for p in pledges:
        p_dict = p.to_dict()
        req = BloodRequest.query.filter_by(request_id=p.request_id).first()
        if req:
            p_dict['requiredBloodGroup'] = req.required_blood_group
            p_dict['hospital'] = req.hospital
            p_dict['requestStatus'] = req.status
        result.append(p_dict)
    return jsonify(result), 200

@app.route('/api/pledges/<pledge_id>', methods=['DELETE'])
def cancel_pledge(pledge_id):
    pledge = DonationPledge.query.filter_by(pledge_id=pledge_id).first()
    if not pledge:
        return jsonify({'error': 'Pledge not found'}), 404

    req_id = pledge.request_id
    db.session.delete(pledge)
    db.session.commit()

    remaining_pledges = DonationPledge.query.filter_by(request_id=req_id).count()
    req = BloodRequest.query.filter_by(request_id=req_id).first()
    if req and remaining_pledges == 0 and req.status == 'in_progress':
        req.status = 'pending'
        db.session.commit()

    return jsonify({'message': 'Pledge cancelled successfully!'}), 200

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'message': 'Blood Donation API is running!'}), 200

@app.route('/api/donors/all', methods=['GET'])
def get_all_donors():
    donors = Donor.query.all()
    return jsonify([donor.to_dict() for donor in donors]), 200

@app.route('/api/donors/<donor_id>', methods=['GET'])
def get_donor(donor_id):
    donor = Donor.query.filter_by(donor_id=donor_id).first()
    if donor:
        return jsonify(donor.to_dict()), 200
    else:
        return jsonify({'error': 'Donor not found'}), 404

@app.route('/api/donors/<donor_id>', methods=['PUT'])
def update_donor(donor_id):
    data = request.json
    donor = Donor.query.filter_by(donor_id=donor_id).first()

    if not donor:
        return jsonify({'error': 'Donor not found'}), 404

    donor.full_name = data.get('fullName', donor.full_name)
    donor.blood_group = data.get('bloodGroup', donor.blood_group)
    donor.address = data.get('address', donor.address)
    donor.contact = data.get('contact', donor.contact)
    donor.available = data.get('available', donor.available)

    db.session.commit()
    return jsonify({'message': 'Profile updated successfully!', 'donor': donor.to_dict()}), 200

if __name__ == '__main__':
    app.run(debug=True, port=5000)